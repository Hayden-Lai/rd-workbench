<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import type { CrossMonthItem } from '../../api/points';

defineProps<{
  items: CrossMonthItem[];
}>();

function formatPoints(value: number): number {
  return Number(Number(value).toFixed(2));
}
</script>

<template>
  <div class="cross-month-lines">
    <BaseEmpty v-if="items.length === 0" description="暂无跨月任务" />
    <div v-else class="cross-table-wrap">
      <table class="cross-table">
        <thead>
          <tr>
            <th>任务编号</th>
            <th>任务标题</th>
            <th>月份</th>
            <th>预分</th>
            <th>尾款</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in items" :key="`${item.taskNo}-${item.month}-${index}`">
            <td class="task-no">{{ item.taskNo }}</td>
            <td>{{ item.title }}</td>
            <td>{{ item.month }}</td>
            <td>{{ formatPoints(item.prepaidPoints) }}</td>
            <td>{{ formatPoints(item.tailPoints) }}</td>
            <td>{{ item.settled ? '已结算' : '待结算' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.cross-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.cross-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.cross-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.cross-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.cross-table tr:last-child td {
  border-bottom: 0;
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}
</style>
