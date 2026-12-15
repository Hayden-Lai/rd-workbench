<script setup lang="ts">
import { ArrowDown } from '@element-plus/icons-vue';
import type { SettlementStatus } from '../../api/settlement';

withDefaults(
  defineProps<{
    batchStatus: SettlementStatus;
    canPublish?: boolean;
    loading?: boolean;
  }>(),
  { canPublish: false, loading: false },
);

const emit = defineEmits<{
  'generate-draft': [];
  check: [];
  publish: [];
  'new-version': [];
}>();
</script>

<template>
  <div class="settlement-actions">
    <template v-if="batchStatus === 'draft'">
      <el-button
        v-if="canPublish"
        type="primary"
        size="small"
        :disabled="loading"
        :loading="loading"
        @click="emit('publish')"
      >
        发布
      </el-button>

      <el-dropdown
        v-if="canPublish"
        trigger="click"
        :show-timeout="0"
        :hide-timeout="0"
        :persistent="false"
        :teleported="false"
      >
        <el-button size="small" :disabled="loading">
          更多
          <el-icon class="el-icon--right">
            <ArrowDown />
          </el-icon>
        </el-button>

        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="emit('generate-draft')">
              生成草稿
            </el-dropdown-item>
            <el-dropdown-item @click="emit('check')">
              检查异常
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>

    <template v-else>
      <el-button
        v-if="canPublish"
        type="primary"
        size="small"
        :disabled="loading"
        :loading="loading"
        @click="emit('new-version')"
      >
        生成新版本
      </el-button>
    </template>
  </div>
</template>

<style scoped>
.settlement-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
