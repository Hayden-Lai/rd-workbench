<script setup lang="ts">
import BaseButton from '../base/BaseButton.vue';
import BaseEmpty from '../base/BaseEmpty.vue';
import BaseModal from '../base/BaseModal.vue';
import {
  downloadAttachment,
  type AcceptanceAttachment,
} from './acceptanceApi';

withDefaults(
  defineProps<{
    canReview?: boolean;
    visible?: boolean;
    evidence?: {
      text: string;
      version: number;
      attachments: AcceptanceAttachment[];
    } | null;
  }>(),
  { visible: false, evidence: null, canReview: false },
);

const emit = defineEmits<{
  'update:visible': [value: boolean];
  pass: [];
  reject: [];
}>();

function formatSize(size: number): string {
  if (size <= 0) return '—';
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}
</script>

<template>
  <BaseModal
    :visible="visible"
    title="证据详情"
    :footer="false"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="evidence-dialog">
      <template v-if="evidence">
        <div class="evidence-meta">版本 V{{ evidence.version }}</div>
        <p class="evidence-body">{{ evidence.text || '暂无证据文本' }}</p>

        <BaseEmpty
          v-if="evidence.attachments.length === 0"
          description="暂无附件"
        />
        <ul v-else class="attachment-list">
          <li v-for="attachment in evidence.attachments" :key="attachment.id">
            <span class="attachment-name">{{ attachment.originalName }}</span>
            <span class="attachment-size">{{ formatSize(attachment.size) }}</span>
            <BaseButton
              type="button"
              variant="secondary"
              size="sm"
              @click="downloadAttachment(attachment.id)"
            >
              下载
            </BaseButton>
          </li>
        </ul>
      </template>
      <BaseEmpty v-else description="暂无证据" />
      <div v-if="canReview" class="evidence-actions">
        <BaseButton type="button" variant="danger" size="sm" @click="emit('reject')">打回</BaseButton>
        <BaseButton type="button" variant="primary" size="sm" @click="emit('pass')">通过</BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.evidence-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
}
.evidence-dialog {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.evidence-meta {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-body {
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  font-size: 11.5px;
  white-space: pre-wrap;
  max-height: 260px;
  overflow-y: auto;
}

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.attachment-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  font-size: 11px;
}

.attachment-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment-size {
  color: var(--muted);
}
</style>
