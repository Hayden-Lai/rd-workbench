<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseError from '../base/BaseError.vue';
import BaseLoading from '../base/BaseLoading.vue';
import type { TeamLoad } from '../../api/dashboard';

withDefaults(
  defineProps<{
    items: TeamLoad[];
    loading?: boolean;
    error?: string;
  }>(),
  { loading: false, error: '' },
);
</script>

<template>
  <div class="team-load-list">
    <BaseLoading v-if="loading" text="成员负荷加载中..." />
    <BaseError v-else-if="error" :description="error" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无成员负荷数据" />
    <div v-else class="team-table-wrap">
      <table class="team-table">
        <thead>
          <tr>
            <th>姓名</th>
            <th>组别</th>
            <th>可用容量</th>
            <th>已分配人天</th>
            <th>负荷率</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.userId">
            <td>{{ item.userName }}</td>
            <td>{{ item.orgUnit }}</td>
            <td>{{ item.capacity }}</td>
            <td>{{ item.plannedDays }}</td>
            <td :class="{ 'text-danger': item.loadRate > 110 }">
              {{ item.loadRate }}%
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.team-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.team-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.team-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.team-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.team-table tr:last-child td {
  border-bottom: 0;
}

.text-danger {
  color: var(--state-danger);
  font-weight: 600;
}
</style>
