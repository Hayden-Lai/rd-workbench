<script setup lang="ts">
import { computed } from 'vue';
import { usePermission } from '../../composables/usePermission';
import type { Task } from '../../api/tasks';

const props = withDefaults(
  defineProps<{
    tasks: Task[];
    loading?: boolean;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
  }>(),
  {
    loading: false,
    emptyText: '暂无任务',
    total: 0,
    page: 1,
    pageSize: 20,
  },
);

const emit = defineEmits<{
  action: [
    payload: {
      type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
      task: Task;
    },
  ];
  cancel: [task: Task];
  pageChange: [payload: { page: number; pageSize: number }];
}>();

const { hasPermission } = usePermission();
const canEdit = computed(() => hasPermission('task.progress'));

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const PRIORITY_TYPE: Record<string, 'danger' | 'warning' | 'primary' | 'info'> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'info',
};

const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

function asTask(row: unknown): Task {
  return row as Task;
}

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function canStart(task: Task): boolean {
  return canEdit.value && ['draft', 'todo'].includes(task.status);
}

function canProgress(task: Task): boolean {
  return canEdit.value && ['active', 'blocked'].includes(task.status);
}

function canBlock(task: Task): boolean {
  return canEdit.value && task.status === 'active';
}

function canUnblock(task: Task): boolean {
  return canEdit.value && task.status === 'blocked';
}

function canSubmit(task: Task): boolean {
  return canEdit.value && task.status === 'active';
}

function canCancel(task: Task): boolean {
  return (
    canEdit.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.status)
  );
}

function mainAction(task: Task): 'start' | 'progress' {
  return canStart(task) ? 'start' : 'progress';
}

function emitAction(
  type: 'progress' | 'block' | 'unblock' | 'submit',
  task: Task,
): void {
  emit('action', { type, task });
}

function handleCurrentChange(currentPage: number): void {
  emit('pageChange', { page: currentPage, pageSize: props.pageSize });
}

function handleSizeChange(size: number): void {
  emit('pageChange', { page: 1, pageSize: size });
}
</script>

<template>
  <div class="task-list">
    <div v-loading="loading" class="task-list-inner">
      <el-empty
        v-if="!loading && tasks.length === 0"
        :description="emptyText"
      />
      <template v-else>
        <div class="task-list-table-wrap">
          <el-table :data="tasks" row-key="id">
            <el-table-column label="任务编号" width="110">
              <template #default="{ row }">
                <span class="task-no">{{ asTask(row).taskNo }}</span>
              </template>
            </el-table-column>
            <el-table-column label="标题" min-width="180">
              <template #default="{ row }">
                <RouterLink :to="`/tasks/${asTask(row).id}`" class="task-link">
                  {{ asTask(row).title }}
                </RouterLink>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <span
                  class="status-cell"
                  :data-task-id="asTask(row).id"
                >
                  <span
                    class="status-dot"
                    :class="`status-dot--${asTask(row).status}`"
                  ></span>
                  {{ STATUS_LABEL[asTask(row).status] ?? asTask(row).status }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="优先级" width="90">
              <template #default="{ row }">
                <el-tag
                  :type="PRIORITY_TYPE[asTask(row).priority] ?? 'info'"
                  size="small"
                >
                  {{ asTask(row).priority }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="截止日期" width="120">
              <template #default="{ row }">
                <span :class="{ 'task-due--overdue': isOverdue(asTask(row)) }">
                  {{ asTask(row).dueDate }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="进度" width="90">
              <template #default="{ row }">
                {{ asTask(row).progress }}%
              </template>
            </el-table-column>
            <el-table-column label="操作" width="190">
              <template #default="{ row }">
                <div class="row-actions" :data-task-id="asTask(row).id">
                  <el-button
                    v-if="canStart(asTask(row))"
                    type="primary"
                    size="small"
                    @click="emit('action', { type: 'start', task: asTask(row) })"
                  >
                    开始
                  </el-button>
                  <el-button
                    v-else-if="canProgress(asTask(row))"
                    type="primary"
                    size="small"
                    @click="
                      emit('action', {
                        type: mainAction(asTask(row)),
                        task: asTask(row),
                      })
                    "
                  >
                    更新进度
                  </el-button>

                  <el-dropdown trigger="click" :teleported="false">
                    <el-button size="small" text>更多</el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item
                          v-if="canBlock(asTask(row))"
                          @click="emitAction('block', asTask(row))"
                        >
                          阻塞
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canUnblock(asTask(row))"
                          @click="emitAction('unblock', asTask(row))"
                        >
                          解除阻塞
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canSubmit(asTask(row))"
                          @click="emitAction('submit', asTask(row))"
                        >
                          提交验收
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canCancel(asTask(row))"
                          class="danger-item"
                          @click="emit('cancel', asTask(row))"
                        >
                          取消任务
                        </el-dropdown-item>
                        <el-dropdown-item>
                          <RouterLink
                            :to="`/tasks/${asTask(row).id}`"
                            class="task-link"
                          >
                            查看详情
                          </RouterLink>
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div v-if="tasks.length > 0" class="task-list-pagination">
          <el-pagination
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next"
            @current-change="handleCurrentChange"
            @size-change="handleSizeChange"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.task-list {
  width: 100%;
}

.task-list-inner {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-list-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.task-link {
  color: var(--fg);
  font-weight: 550;
  text-decoration: none;
}

.task-link:hover {
  color: var(--accent);
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--surface-3);
}

.status-dot--active {
  background: var(--state-success);
}

.status-dot--blocked,
.status-dot--rejected {
  background: var(--state-danger);
}

.status-dot--pending {
  background: var(--state-warn);
}

.status-dot--accepted {
  background: var(--accent);
}

.task-due--overdue {
  color: var(--state-danger);
  font-weight: 600;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.danger-item {
  color: var(--state-danger);
}

.task-list-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 2px;
}
</style>
