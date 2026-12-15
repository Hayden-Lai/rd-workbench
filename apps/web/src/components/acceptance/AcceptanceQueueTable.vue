<script setup lang="ts">
import { computed } from 'vue';
import type { AcceptanceQueueItem } from './acceptanceApi';

const props = withDefaults(
  defineProps<{
    items: AcceptanceQueueItem[];
    loading?: boolean;
    selectedIds?: string[];
  }>(),
  { loading: false, selectedIds: () => [] },
);

const emit = defineEmits<{
  pass: [taskId: string];
  reject: [taskId: string];
  viewEvidence: [taskId: string];
  selectionChange: [ids: string[]];
}>();

type CheckboxValue = boolean | string | number;

const selected = computed(() => new Set(props.selectedIds));
const allSelected = computed(
  () => props.items.length > 0 && props.items.every((item) => selected.value.has(item.taskId)),
);

const todayDate = new Date().toISOString().slice(0, 10);

function isOverdue(row: unknown): boolean {
  if (typeof row !== 'object' || row === null || !('dueAt' in row)) {
    return false;
  }
  const dueAt = row.dueAt;
  return typeof dueAt === 'string' && dueAt !== '' && dueAt < todayDate;
}

function toggleAll(checked: CheckboxValue): void {
  emit(
    'selectionChange',
    checked === true ? props.items.map((item) => item.taskId) : [],
  );
}

function toggleOne(taskId: string, checked: CheckboxValue): void {
  const next = new Set(props.selectedIds);
  if (checked === true) {
    next.add(taskId);
  } else {
    next.delete(taskId);
  }
  emit('selectionChange', [...next]);
}

function handleCommand(command: string, row: unknown): void {
  if (typeof row !== 'object' || row === null || !('taskId' in row)) {
    return;
  }
  const taskId = row.taskId;
  if (typeof taskId !== 'string') {
    return;
  }
  if (command === 'pass') {
    emit('pass', taskId);
  }
  if (command === 'reject') {
    emit('reject', taskId);
  }
}
</script>

<template>
  <div v-if="loading" class="table-loading">
    <el-skeleton :rows="4" animated />
  </div>

  <div v-else-if="items.length === 0" class="table-empty">
    <el-empty description="暂无验收任务" />
  </div>

  <el-table v-else :data="items" size="small" class="acceptance-table">
    <el-table-column width="40" align="center">
      <template #header>
        <el-checkbox
          :model-value="allSelected"
          aria-label="全选"
          @change="toggleAll"
        />
      </template>
      <template #default="{ row }">
        <el-checkbox
          :model-value="selected.has(row.taskId)"
          :aria-label="`选择 ${row.taskNo}`"
          @change="toggleOne(row.taskId, $event)"
        />
      </template>
    </el-table-column>

    <el-table-column label="任务编号" width="100">
      <template #default="{ row }">
        <span
          class="task-no"
          :class="{ 'is-overdue-text': isOverdue(row) }"
        >
          {{ row.taskNo }}
        </span>
      </template>
    </el-table-column>

    <el-table-column label="标题" min-width="180" show-overflow-tooltip>
      <template #default="{ row }">
        <span :class="{ 'is-overdue-text': isOverdue(row) }">
          {{ row.title }}
        </span>
      </template>
    </el-table-column>

    <el-table-column prop="ownerName" label="负责人" width="100" />
    <el-table-column prop="category" label="类别" width="80" />

    <el-table-column label="提交时间" width="110">
      <template #default="{ row }">
        <span :class="{ 'is-overdue-text': isOverdue(row) }">
          {{ row.submittedAt?.slice(0, 10) ?? '—' }}
        </span>
      </template>
    </el-table-column>

    <el-table-column label="证据字数" width="80" align="right">
      <template #default="{ row }">
        {{ [...row.evidenceText].length }}
      </template>
    </el-table-column>

    <el-table-column label="抽检" width="70" align="center">
      <template #default="{ row }">
        <el-tag :type="row.sampled ? 'warning' : 'info'" size="small">
          {{ row.sampled ? '抽中' : '未抽中' }}
        </el-tag>
      </template>
    </el-table-column>

    <el-table-column label="操作" width="140" align="right">
      <template #default="{ row }">
        <div class="row-actions">
          <el-button size="small" @click="emit('viewEvidence', row.taskId)">
            查看证据
          </el-button>

          <el-dropdown
            trigger="click"
            :teleported="false"
            class="more-dropdown"
            @command="handleCommand($event, row)"
          >
            <el-button size="small" class="more-trigger">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="pass">通过</el-dropdown-item>
                <el-dropdown-item command="reject">驳回</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped>
.acceptance-table {
  width: 100%;
}

:deep(.el-table) {
  --el-table-border-color: var(--border);
  --el-table-header-bg-color: var(--surface-2);
  --el-table-row-hover-bg-color: var(--surface-warm);
}

:deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
}

:deep(.el-table .cell) {
  padding: 0 8px;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}

.is-overdue-text {
  color: var(--danger);
  font-weight: 600;
}

.row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}

.more-dropdown {
  vertical-align: middle;
}

.table-loading,
.table-empty {
  padding: 20px 0;
}
</style>
