<script setup lang="ts">
import { ElMessage } from 'element-plus';

withDefaults(
  defineProps<{
    visible?: boolean;
    password?: string | null;
  }>(),
  { visible: false, password: null },
);

const emit = defineEmits<{
  close: [];
}>();

async function copyPassword(password: string | null): Promise<void> {
  if (!password) return;
  try {
    await navigator.clipboard.writeText(password);
    ElMessage.success('已复制到剪贴板');
  } catch {
    // 剪贴板不可用时仍可手动复制。
  }
}
</script>

<template>
  <el-dialog
    v-if="visible"
    :model-value="visible"
    title="重置密码"
    width="420px"
    :close-on-click-modal="false"
    @update:model-value="!$event && emit('close')"
  >
    <div class="reset-password">
      <p class="reset-hint">请立即复制并转交，本次关闭后不再显示。</p>
      <div class="reset-row">
        <code class="reset-value">{{ password ?? '' }}</code>
        <el-button
          size="small"
          :disabled="!password"
          @click="copyPassword(password ?? null)"
        >
          复制
        </el-button>
      </div>
    </div>

    <template #footer>
      <el-button type="primary" @click="emit('close')">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.reset-password {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.reset-hint {
  font-size: 11px;
  color: var(--muted);
}

.reset-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.reset-value {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.5px;
}
</style>
