<script setup lang="ts">
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';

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
  } catch {
    // 剪贴板不可用时仍可手动复制。
  }
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="重置密码"
    :footer="false"
    @update:visible="!$event && emit('close')"
  >
    <div class="reset-password">
      <p class="reset-hint">请立即复制并转交，本次关闭后不再显示。</p>
      <div class="reset-row">
        <code class="reset-value">{{ password ?? '' }}</code>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          :disabled="!password"
          @click="copyPassword(password ?? null)"
        >
          复制
        </BaseButton>
      </div>
      <div class="reset-actions">
        <BaseButton type="button" variant="primary" size="sm" @click="emit('close')">
          关闭
        </BaseButton>
      </div>
    </div>
  </BaseModal>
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

.reset-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
