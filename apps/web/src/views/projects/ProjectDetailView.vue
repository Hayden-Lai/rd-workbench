<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import dayjs from 'dayjs';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  addProjectMember,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  removeProjectMember,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import ProjectGantt from './ProjectGantt.vue';
import ProjectAttachments from './ProjectAttachments.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
type ProjectStatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const TASK_STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
  closed: '已关闭',
};

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const project = ref<ProjectDetail | null>(null);
const tasks = ref<ProjectTask[]>([]);
const statusLogs = ref<ProjectStatusLog[]>([]);
const activeTab = ref<
  'overview' | 'tasks' | 'members' | 'gantt' | 'attachments'
>('overview');

const showEditDialog = ref(false);
const statusDialogVisible = ref(false);
const statusDialogAction = ref<ProjectStatusAction>('pause');
const deliverableSaving = ref(false);

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const addMemberVisible = ref(false);
const addMemberSubmitting = ref(false);
const addMemberForm = reactive<{
  user_id: number | null;
  member_role: 'member' | 'observer';
}>({
  user_id: null,
  member_role: 'member',
});

const projectId = computed(() => String(route.params.id ?? ''));
const todayForGantt = dayjs().format('YYYY-MM-DD');

const canManage = computed(() => project.value?.can_manage ?? false);

const canEditDeliverables = computed(
  () =>
    canManage.value &&
    (project.value?.status === 'active' || project.value?.status === 'paused'),
);

const mainStatusAction = computed<ProjectStatusAction | null>(() => {
  if (!canManage.value || !project.value) return null;
  if (project.value.status === 'active') return 'complete';
  if (project.value.status === 'paused') return 'resume';
  if (project.value.status === 'completed') return 'reopen';
  return null;
});

const mainActionLabel = computed(() => {
  switch (mainStatusAction.value) {
    case 'complete':
      return '完成';
    case 'resume':
      return '恢复';
    case 'reopen':
      return '重新打开';
    default:
      return '';
  }
});

const moreActions = computed<
  Array<{ command: string; label: string; danger?: boolean }>
>(() => {
  if (!canManage.value || !project.value) return [];
  const status = project.value.status;
  const actions: Array<{ command: string; label: string; danger?: boolean }> =
    [];

  if (status === 'active' || status === 'paused' || status === 'completed') {
    actions.push({ command: 'edit', label: '编辑' });
  }
  if (status === 'active') {
    actions.push({ command: 'pause', label: '暂停' });
  }
  if (status === 'active' || status === 'paused') {
    actions.push({ command: 'cancel', label: '取消', danger: true });
  }
  actions.push({ command: 'delete', label: '删除', danger: true });

  return actions;
});

const availableMemberOptions = computed(() => {
  const existingIds = (project.value?.members ?? []).map(
    (member) => member.user_id,
  );
  return memberOptions.value.filter(
    (option) => !existingIds.includes(option.id),
  );
});

function taskStatusText(status: string): string {
  return TASK_STATUS_TEXT[status] ?? status;
}

function taskStatusTagType(status: string): ElTagType {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted' || status === 'closed') return 'primary';
  return 'info';
}

function projectStatusText(status: string): string {
  return PROJECT_STATUS_META[status]?.label ?? status;
}

const projectStatusMeta = computed(() => {
  const status = project.value?.status ?? 'active';
  return (
    PROJECT_STATUS_META[status] ?? {
      label: status,
      type: 'info' as ElTagType,
    }
  );
});

const planPeriodText = computed(() => {
  const current = project.value;
  if (!current || !current.plan_start || !current.plan_end) return '—';
  return `${current.plan_start} ~ ${current.plan_end}`;
});

function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (
    tab === 'tasks' ||
    tab === 'members' ||
    tab === 'gantt' ||
    tab === 'attachments'
  ) {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (
    value !== 'overview' &&
    value !== 'tasks' &&
    value !== 'members' &&
    value !== 'gantt' &&
    value !== 'attachments'
  ) {
    return;
  }
  activeTab.value = value;
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function formatDateOnly(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

const pausedText = computed(() => {
  if (!project.value) return '项目已暂停';
  const date = formatDateOnly(project.value.paused_at);
  return date ? `项目已暂停（暂停于 ${date}）` : '项目已暂停';
});

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;

  const [detailResult, taskResult, statusLogResult] = await Promise.allSettled([
    getProject(projectId.value),
    listProjectTasks(projectId.value),
    listProjectStatusLogs(projectId.value),
  ]);

  if (detailResult.status === 'rejected') {
    project.value = null;
    tasks.value = [];
    statusLogs.value = [];
    const cause = detailResult.reason;
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else {
      error.value = messageOf(cause, '加载项目失败，请稍后重试');
    }
  } else {
    project.value = detailResult.value;
    if (taskResult.status === 'fulfilled') {
      tasks.value = taskResult.value.items;
    } else {
      tasks.value = [];
      error.value = messageOf(taskResult.reason, '加载项目任务失败，请稍后重试');
    }
  }

  if (statusLogResult.status === 'fulfilled') {
    statusLogs.value = statusLogResult.value.items;
  } else {
    statusLogs.value = [];
  }

  loading.value = false;
}

function goProjectList(): void {
  void router.push('/projects');
}

function openStatusDialog(action: ProjectStatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}

function openMainAction(): void {
  if (mainStatusAction.value) {
    openStatusDialog(mainStatusAction.value);
  }
}

function handleMoreCommand(command: string): void {
  if (command === 'edit') {
    showEditDialog.value = true;
  } else if (command === 'pause') {
    openStatusDialog('pause');
  } else if (command === 'cancel') {
    openStatusDialog('cancel');
  } else if (command === 'delete') {
    void handleDeleteProject();
  }
}

async function handleStatusDone(): Promise<void> {
  await load();
}

async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}

async function handleDeleteProject(): Promise<void> {
  const current = project.value;
  if (!current) return;

  const ok = await confirmDanger(
    '确认删除该项目？删除后项目将不可见，此操作不可撤销。',
    { title: '删除项目', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProject(current.id);
    ElMessage.success('项目已删除');
    await router.push('/projects');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除项目失败，请稍后重试'));
  }
}

async function onDeliverableChange(
  index: number,
  checked: boolean,
): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;

  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = {
    ...current.deliverables[index],
    done: checked,
  };

  deliverableSaving.value = true;
  try {
    const updated = await updateProject(current.id, {
      deliverables: current.deliverables.map((item) => ({
        text: item.text,
        done: item.done,
      })),
    });
    project.value = updated;
    ElMessage.success('交付物状态已更新');
  } catch (cause) {
    if (project.value) {
      project.value.deliverables[index] = {
        ...project.value.deliverables[index],
        done: previous,
      };
    }
    ElMessage.error(messageOf(cause, '更新交付物失败，请稍后重试'));
  } finally {
    deliverableSaving.value = false;
  }
}

async function loadMemberOptionsData(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause, '加载成员选项失败');
  } finally {
    memberOptionsLoading.value = false;
  }
}

function openAddMemberDialog(): void {
  addMemberForm.user_id = null;
  addMemberForm.member_role = 'member';
  addMemberVisible.value = true;
  void loadMemberOptionsData();
}

async function confirmAddMember(): Promise<void> {
  const current = project.value;
  if (!current || addMemberSubmitting.value) return;

  if (addMemberForm.user_id === null) {
    ElMessage.error('请选择成员');
    return;
  }

  addMemberSubmitting.value = true;
  try {
    await addProjectMember(current.id, {
      user_id: addMemberForm.user_id,
      member_role: addMemberForm.member_role,
    });
    ElMessage.success('成员已添加');
    addMemberVisible.value = false;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '添加成员失败，请稍后重试'));
  } finally {
    addMemberSubmitting.value = false;
  }
}

interface RemoveMemberTarget {
  user_id: number;
  display_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRemoveMemberTarget(value: unknown): RemoveMemberTarget | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.user_id !== 'number' ||
    typeof value.display_name !== 'string'
  ) {
    return null;
  }
  return { user_id: value.user_id, display_name: value.display_name };
}

async function handleRemoveMember(row: unknown): Promise<void> {
  const member = toRemoveMemberTarget(row);
  const current = project.value;
  if (!member || !current) return;

  const ok = await confirmDanger(
    `确认移除成员「${member.display_name}」吗？`,
    { title: '移除成员', confirmText: '移除' },
  );
  if (!ok) return;

  try {
    await removeProjectMember(current.id, member.user_id);
    ElMessage.success('成员已移除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '移除成员失败，请稍后重试'));
  }
}

initTabFromQuery();
onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-detail">
    <el-skeleton
      v-if="loading"
      :rows="8"
      animated
      class="project-detail-skeleton"
    />

    <div v-else-if="notFound" class="project-detail-state">
      <el-empty description="项目不存在或无权查看" />
      <el-button type="primary" @click="goProjectList">
        返回项目列表
      </el-button>
    </div>

    <div v-else-if="error" class="project-detail-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <template v-else-if="project">
      <header class="project-detail-head">
        <div class="project-detail-heading">
          <h1>{{ project.name }}</h1>
          <p class="project-detail-no">{{ project.code }}</p>
        </div>
        <div class="project-detail-head-actions">
          <el-tag :type="projectStatusMeta.type" effect="light">
            {{ projectStatusMeta.label }}
          </el-tag>

          <el-button
            v-if="mainStatusAction"
            type="primary"
            data-testid="project-main-action"
            @click="openMainAction"
          >
            {{ mainActionLabel }}
          </el-button>

          <el-dropdown
            v-if="moreActions.length > 0"
            trigger="click"
            @command="handleMoreCommand"
          >
            <el-button
              size="small"
              :icon="MoreFilled"
              data-testid="project-more-actions"
            >
              更多
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in moreActions"
                  :key="item.command"
                  :command="item.command"
                  :divided="item.danger"
                >
                  <span :class="{ 'project-danger-item': item.danger }">
                    {{ item.label }}
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <div class="project-detail-grid">
        <div class="project-detail-main">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="概览" name="overview">
              <div v-if="activeTab === 'overview'" class="project-tab-panel">
                <section class="plane-card">
                  <h2>项目概览</h2>
                  <dl class="project-overview-fields">
                    <div>
                      <dt>PM</dt>
                      <dd>{{ project.pm_name }}</dd>
                    </div>
                    <div>
                      <dt>计划周期</dt>
                      <dd>{{ planPeriodText }}</dd>
                    </div>
                    <div>
                      <dt>难度</dt>
                      <dd>{{ project.difficulty }}</dd>
                    </div>
                    <div>
                      <dt>优先级</dt>
                      <dd>{{ project.priority }}</dd>
                    </div>
                    <div>
                      <dt>成员数</dt>
                      <dd>{{ project.member_count }}</dd>
                    </div>
                    <div>
                      <dt>任务完成</dt>
                      <dd>
                        {{ project.task_accepted }} / {{ project.task_total }}
                      </dd>
                    </div>
                    <div class="project-overview-progress">
                      <dt>进度</dt>
                      <dd>
                        <el-progress
                          :percentage="project.progress"
                          :stroke-width="8"
                          :show-text="true"
                        />
                      </dd>
                    </div>
                  </dl>
                </section>

                <section class="plane-card">
                  <h2>描述</h2>
                  <p v-if="project.description" class="project-description">
                    {{ project.description }}
                  </p>
                  <p v-else class="project-muted">暂无描述</p>
                </section>

                <section class="plane-card">
                  <h2>交付物 DoD 清单</h2>
                  <ul
                    v-if="project.deliverables.length > 0"
                    class="project-deliverable-list"
                  >
                    <li
                      v-for="(item, index) in project.deliverables"
                      :key="index"
                      class="project-deliverable-item"
                      :class="{ 'is-done': item.done }"
                    >
                      <el-checkbox
                        v-if="canEditDeliverables"
                        :model-value="item.done"
                        :disabled="deliverableSaving"
                        @change="
                          (checked) => onDeliverableChange(index, Boolean(checked))
                        "
                      >
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </el-checkbox>
                      <template v-else>
                        <span
                          class="project-deliverable-mark"
                          aria-hidden="true"
                        >
                          {{ item.done ? '✓' : '○' }}
                        </span>
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </template>
                    </li>
                  </ul>
                  <p v-else class="project-muted">未设置交付物</p>
                </section>

                <el-alert
                  v-if="project.status === 'paused'"
                  type="warning"
                  :title="pausedText"
                  show-icon
                  :closable="false"
                  class="project-paused-alert"
                />

                <section class="plane-card">
                  <h2>状态变更</h2>
                  <el-timeline
                    v-if="statusLogs.length > 0"
                    class="project-status-timeline"
                  >
                    <el-timeline-item
                      v-for="log in statusLogs"
                      :key="log.id"
                      :timestamp="formatDateTime(log.created_at)"
                      class="project-status-log"
                    >
                      <p class="project-status-log-title">
                        {{ projectStatusText(log.from_status) }} →
                        {{ projectStatusText(log.to_status) }}
                      </p>
                      <p class="project-status-log-reason">{{ log.reason }}</p>
                      <p class="status-log-actor">
                        操作人：{{ log.actor_name }}
                      </p>
                    </el-timeline-item>
                  </el-timeline>
                  <p v-else class="project-muted">暂无状态变更记录</p>
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="任务" name="tasks">
              <div v-if="activeTab === 'tasks'" class="project-tab-panel">
                <section class="plane-card">
                  <template v-if="tasks.length > 0">
                    <el-table
                      :data="tasks"
                      class="project-task-table"
                      data-testid="project-task-table"
                    >
                      <el-table-column label="标题" min-width="200">
                        <template #default="{ row }">
                          <router-link
                            :to="`/tasks/${row.id}`"
                            class="project-task-link"
                          >
                            {{ row.title }}
                          </router-link>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="owner_name"
                        label="负责人"
                        width="100"
                      />
                      <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                          <el-tag :type="taskStatusTagType(row.status)">
                            {{ taskStatusText(row.status) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="start_date"
                        label="计划开始"
                        width="110"
                      />
                      <el-table-column
                        prop="due_date"
                        label="计划结束"
                        width="110"
                      />
                      <el-table-column
                        v-if="project.show_points"
                        label="积分"
                        width="80"
                        align="right"
                      >
                        <template #default="{ row }">
                          {{ row.fixed_points === null ? '—' : row.fixed_points }}
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="项目下还没有任务"
                    class="project-task-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="成员" name="members">
              <div v-if="activeTab === 'members'" class="project-tab-panel">
                <section class="plane-card">
                  <div class="project-member-card-head">
                    <h2>成员</h2>
                    <el-button
                      v-if="project.can_manage"
                      type="primary"
                      size="small"
                      data-testid="project-add-member"
                      @click="openAddMemberDialog"
                    >
                      添加成员
                    </el-button>
                  </div>

                  <template v-if="project.members.length > 0">
                    <el-table
                      :data="project.members"
                      class="project-member-table"
                      data-testid="project-member-table"
                    >
                      <el-table-column
                        prop="display_name"
                        label="姓名"
                        width="120"
                      />
                      <el-table-column label="角色" min-width="140">
                        <template #default="{ row }">
                          <el-tag v-if="row.is_pm" type="primary">
                            项目经理
                          </el-tag>
                          <span v-else>
                            {{ row.member_role === 'observer' ? '观察者' : '成员' }}
                          </span>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="open_task_count"
                        label="进行中任务数"
                        width="120"
                        align="right"
                      />
                      <el-table-column
                        v-if="project.can_manage"
                        label="操作"
                        width="90"
                      >
                        <template #default="{ row }">
                          <el-button
                            v-if="!row.is_pm"
                            link
                            type="danger"
                            size="small"
                            data-testid="project-remove-member"
                            @click="handleRemoveMember(row)"
                          >
                            移除
                          </el-button>
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="暂无成员"
                    class="project-member-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="甘特" name="gantt">
              <div v-if="activeTab === 'gantt'" class="project-tab-panel">
                <ProjectGantt
                  :project-id="projectId"
                  :can-manage="project?.can_manage ?? false"
                  :status="project?.status ?? ''"
                  :today="todayForGantt"
                />
              </div>
            </el-tab-pane>

            <el-tab-pane label="附件" name="attachments">
              <div v-if="activeTab === 'attachments'" class="project-tab-panel">
                <ProjectAttachments :project-id="projectId" />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <aside class="project-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>PM</dt>
                <dd>{{ project.pm_name }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <el-tag :type="projectStatusMeta.type" effect="light">
                    {{ projectStatusMeta.label }}
                  </el-tag>
                </dd>
              </div>
              <div>
                <dt>计划周期</dt>
                <dd>{{ planPeriodText }}</dd>
              </div>
              <div>
                <dt>难度</dt>
                <dd>{{ project.difficulty }}</dd>
              </div>
              <div>
                <dt>优先级</dt>
                <dd>{{ project.priority }}</dd>
              </div>
              <div>
                <dt>成员数</dt>
                <dd>{{ project.member_count }}</dd>
              </div>
              <div>
                <dt>任务完成</dt>
                <dd>
                  {{ project.task_accepted }} / {{ project.task_total }}
                </dd>
              </div>
              <div>
                <dt>进度</dt>
                <dd>
                  <el-progress
                    :percentage="project.progress"
                    :stroke-width="8"
                    :show-text="true"
                  />
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <ProjectFormDialog
        v-if="showEditDialog"
        v-model="showEditDialog"
        mode="edit"
        :project="project"
        @saved="handleProjectSaved"
        @cancel="showEditDialog = false"
      />

      <ProjectStatusDialog
        v-if="statusDialogVisible"
        v-model="statusDialogVisible"
        :action="statusDialogAction"
        :project="project"
        @done="handleStatusDone"
        @cancel="statusDialogVisible = false"
      />

      <el-dialog
        v-model="addMemberVisible"
        title="添加成员"
        width="420px"
        destroy-on-close
        append-to-body
        class="project-add-member-dialog"
      >
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="成员" required>
            <el-select
              v-model="addMemberForm.user_id"
              filterable
              placeholder="请选择成员"
              :loading="memberOptionsLoading"
              class="project-form-full"
            >
              <el-option
                v-for="option in availableMemberOptions"
                :key="option.id"
                :label="option.display_name"
                :value="option.id"
              />
              <template #empty>
                <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
                <span v-else>暂无成员可选</span>
              </template>
            </el-select>
          </el-form-item>

          <el-form-item label="角色" required>
            <el-select
              v-model="addMemberForm.member_role"
              class="project-form-full"
            >
              <el-option label="成员" value="member" />
              <el-option label="观察者" value="observer" />
            </el-select>
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="addMemberVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="addMemberSubmitting"
            @click="confirmAddMember"
          >
            确定
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-detail-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-detail-heading {
  min-width: 0;
}

.project-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.project-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.project-tab-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.project-overview-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .project-overview-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.project-overview-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-overview-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-overview-progress {
  grid-column: span 2;
}

.project-description {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--fg);
  white-space: pre-wrap;
}

.project-muted {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}

.project-deliverable-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.project-deliverable-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--fg);
}

.project-deliverable-item :deep(.el-checkbox) {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}

.project-deliverable-item :deep(.el-checkbox__label) {
  white-space: normal;
  line-height: 1.5;
}

.project-deliverable-mark {
  flex-shrink: 0;
  width: 18px;
  text-align: center;
  color: var(--muted);
}

.project-deliverable-text {
  overflow-wrap: anywhere;
}

.project-deliverable-item.is-done .project-deliverable-mark {
  color: var(--state-success);
}

.project-deliverable-item.is-done .project-deliverable-text {
  text-decoration: line-through;
  color: var(--muted);
}

.project-paused-alert {
  margin-top: 0;
}

.project-status-timeline {
  padding-left: var(--space-2);
}

.project-status-log-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-log-reason {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
}

.status-log-actor {
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-task-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-task-link:hover {
  text-decoration: underline;
}

.project-danger-item {
  color: var(--state-danger);
}

.project-member-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.project-member-card-head h2 {
  margin: 0;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-form-full {
  width: 100%;
}

.project-detail :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-detail :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .project-detail-head-actions {
    justify-content: flex-start;
  }

  .project-detail-grid {
    flex-direction: column;
  }

  .project-detail-aside {
    width: 100%;
  }
}
</style>
