<script setup lang="ts">
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseLoading from '../base/BaseLoading.vue';
import type { SettlementRow } from '../../api/settlement';

withDefaults(
  defineProps<{
    rows: SettlementRow[];
    loading?: boolean;
  }>(),
  { loading: false },
);
</script>

<template>
  <div class="settlement-table">
    <BaseLoading v-if="loading" text="结算行加载中..." />
    <BaseEmpty v-else-if="rows.length === 0" description="暂无结算行" />
    <div v-else class="settlement-table-wrap">
      <table class="settlement-table-grid">
        <thead>
          <tr>
            <th>用户</th>
            <th>A 分</th>
            <th>B 分</th>
            <th>C 分</th>
            <th>D 分</th>
            <th>总分</th>
            <th>A 完成率</th>
            <th>A 占比</th>
            <th>反馈</th>
            <th>KPI 原始</th>
            <th>KPI 封顶</th>
            <th>KPI 结算</th>
            <th>规则版本</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id">
            <td>{{ row.userId }}</td>
            <td>{{ row.aPoints }}</td>
            <td>{{ row.bPoints }}</td>
            <td>{{ row.cPoints }}</td>
            <td>{{ row.dPoints }}</td>
            <td class="total">{{ row.totalPoints }}</td>
            <td>{{ row.aRate }}%</td>
            <td>{{ row.aShare }}%</td>
            <td>{{ row.feedback }}</td>
            <td>{{ row.kpiRaw }}</td>
            <td>{{ row.kpiCapped }}</td>
            <td>{{ row.kpiScore }}</td>
            <td>{{ row.ruleVersionNo }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.settlement-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settlement-table-grid {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}

.settlement-table-grid th {
  padding: 8px 9px;
  text-align: left;
  font-size: 10px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.settlement-table-grid td {
  padding: 8px 9px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.settlement-table-grid tr:last-child td {
  border-bottom: 0;
}

.total {
  font-weight: 600;
  color: var(--fg);
}
</style>
