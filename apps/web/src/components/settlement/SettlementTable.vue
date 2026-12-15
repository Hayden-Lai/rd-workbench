<script setup lang="ts">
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
    <el-skeleton
      v-if="loading"
      :rows="5"
      animated
      class="settlement-table-loading"
    />

    <el-empty v-else-if="rows.length === 0" description="暂无结算行" />

    <el-table v-else :data="rows" size="small" border>
      <el-table-column prop="userId" label="用户" width="80" />
      <el-table-column prop="aPoints" label="A 分" width="80" align="right" />
      <el-table-column prop="bPoints" label="B 分" width="80" align="right" />
      <el-table-column prop="cPoints" label="C 分" width="80" align="right" />
      <el-table-column prop="dPoints" label="D 分" width="80" align="right" />

      <el-table-column label="总分" width="90" align="right">
        <template #default="{ row }">
          <span class="settlement-table-total">{{ row.totalPoints }}</span>
        </template>
      </el-table-column>

      <el-table-column label="A 完成率" width="100" align="right">
        <template #default="{ row }">{{ row.aRate }}%</template>
      </el-table-column>

      <el-table-column label="A 占比" width="90" align="right">
        <template #default="{ row }">{{ row.aShare }}%</template>
      </el-table-column>

      <el-table-column prop="feedback" label="反馈" width="90" />
      <el-table-column prop="kpiRaw" label="KPI 原始" width="100" align="right" />
      <el-table-column prop="kpiCapped" label="KPI 封顶" width="100" align="right" />
      <el-table-column prop="kpiScore" label="KPI 结算" width="100" align="right" />
      <el-table-column prop="ruleVersionNo" label="规则版本" width="90" />
    </el-table>
  </div>
</template>

<style scoped>
.settlement-table {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settlement-table-loading {
  padding: var(--space-3);
}

.settlement-table-total {
  font-weight: 600;
  color: var(--fg);
}
</style>
