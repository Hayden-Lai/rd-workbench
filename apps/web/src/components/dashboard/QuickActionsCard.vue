<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { Component } from 'vue';
import {
  Plus,
  Opportunity,
  Checked,
  Money,
  Service,
  Document,
} from '@element-plus/icons-vue';

interface QuickAction {
  label: string;
  path: string;
  icon: Component;
  show: boolean;
}

const props = defineProps<{
  role: string;
  hasAcceptanceReview: boolean;
  hasSettlement: boolean;
}>();

const router = useRouter();

const actions = computed<QuickAction[]>(() => [
  { label: '新建任务', path: '/tasks/new', icon: Plus, show: true },
  { label: '工作建议', path: '/suggestions', icon: Opportunity, show: true },
  {
    label: '验收中心',
    path: '/acceptance',
    icon: Checked,
    show: props.hasAcceptanceReview,
  },
  {
    label: '结算中心',
    path: '/settlement',
    icon: Money,
    show: props.hasSettlement,
  },
  {
    label: '提交支持单',
    path: '/support/new',
    icon: Service,
    show: props.role === 'sales_ops',
  },
  {
    label: '新建内容需求',
    path: '/content/new',
    icon: Document,
    show: props.role === 'sales_ops',
  },
]);

const visibleActions = computed(() => actions.value.filter((item) => item.show));

function navigate(path: string): void {
  void router.push(path);
}
</script>

<template>
  <el-card class="quick-actions" shadow="never">
    <template #header>快捷操作</template>
    <div class="quick-grid">
      <el-button
        v-for="action in visibleActions"
        :key="action.label"
        :icon="action.icon"
        @click="navigate(action.path)"
      >
        {{ action.label }}
      </el-button>
    </div>
  </el-card>
</template>

<style scoped>
.quick-actions {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
</style>
