<script setup lang="ts">
import { computed } from 'vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseLoading from '../base/BaseLoading.vue';
import BaseTag from '../base/BaseTag.vue';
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

const selected = computed(() => new Set(props.selectedIds));
const allSelected = computed(
  () => props.items.length > 0 && props.items.every((item) => selected.value.has(item.taskId)),
);

function toggleAll(event: Event): void {
  const checked = (event.target as HTMLInputElement).checked;
  emit(
    'selectionChange',
    checked ? props.items.map((item) => item.taskId) : [],
  );
}

function toggleOne(taskId: string, event: Event): void {
  const checked = (event.target as HTMLInputElement).checked;
  const next = new Set(props.selectedIds);
  if (checked) {
    next.add(taskId);
  } else {
    next.delete(taskId);
  }
  emit('selectionChange', [...next]);
}
</script>

<template>
  <BaseLoading v-if="loading" text="验收队列加载中..." />
  <BaseEmpty v-else-if="items.length === 0" description="暂无待验收任务" />
  <div v-else class="acceptance-table-wrap">
    <table class="acceptance-table">
      <thead>
        <tr>
          <th class="check-cell">
            <input
              type="checkbox"
              aria-label="全选"
              :checked="allSelected"
              @change="toggleAll"
            />
          </th>
          <th>任务编号</th>
          <th>标题</th>
          <th>负责人</th>
          <th>类别</th>
          <th>提交时间</th>
          <th>证据字数</th>
          <th>抽检</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.taskId">
          <td class="check-cell">
            <input
              type="checkbox"
              :aria-label="`选择 ${item.taskNo}`"
              :checked="selected.has(item.taskId)"
              @change="toggleOne(item.taskId, $event)"
            />
          </td>
          <td class="task-no">{{ item.taskNo }}</td>
          <td>{{ item.title }}</td>
          <td>{{ item.ownerName }}</td>
          <td>{{ item.category }}</td>
          <td>{{ item.submittedAt?.slice(0, 10) ?? '—' }}</td>
          <td>{{ [...item.evidenceText].length }}</td>
          <td>
            <BaseTag :color="item.sampled ? 'warning' : 'default'" size="sm">
              {{ item.sampled ? '抽中' : '未抽中' }}
            </BaseTag>
          </td>
          <td class="row-actions">
            <button type="button" class="mini-btn" @click="emit('viewEvidence', item.taskId)">
              查看证据
            </button>
            <button type="button" class="mini-btn mini-btn--primary" @click="emit('pass', item.taskId)">
              通过
            </button>
            <button type="button" class="mini-btn mini-btn--danger" @click="emit('reject', item.taskId)">
              驳回
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.acceptance-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.acceptance-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.acceptance-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.acceptance-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.acceptance-table tr:last-child td {
  border-bottom: 0;
}

.check-cell {
  width: 30px;
  text-align: center;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.row-actions {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.mini-btn {
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  font-size: 10.5px;
}

.mini-btn--primary {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent);
}

.mini-btn--danger {
  border-color: var(--danger-border);
  background: var(--danger-soft);
  color: var(--state-danger);
}
</style>
