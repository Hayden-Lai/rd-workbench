<script setup lang="ts">
import {
  downloadAttachment,
  type AcceptanceAttachment,
  type AcceptanceQueueItem,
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
    task?: AcceptanceQueueItem | null;
  }>(),
  { visible: false, evidence: null, canReview: false, task: null },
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

function handleVisibleChange(value: boolean): void {
  emit('update:visible', value);
}
</script>

<template>
  <el-drawer
    :model-value="visible"
    title="证据详情"
    size="480px"
    :close-on-click-modal="false"
    @update:model-value="handleVisibleChange"
  >
    <div class="evidence-dialog">
      <template v-if="evidence">
        <section class="task-info">
          <h3>任务信息</h3>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">任务编号</span>
              <span>{{ task?.taskNo ?? '—' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">版本</span>
              <span>V{{ evidence.version }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">标题</span>
              <span>{{ task?.title ?? '—' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">负责人</span>
              <span>{{ task?.ownerName ?? '—' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">提交时间</span>
              <span>{{ task?.submittedAt?.slice(0, 10) ?? '—' }}</span>
            </div>
          </div>
        </section>

        <section class="evidence-section">
          <h3>证据说明</h3>
          <p class="evidence-body">{{ evidence.text || '暂无证据文本' }}</p>
        </section>

        <section class="attachments">
          <h3>附件列表</h3>
          <el-empty
            v-if="evidence.attachments.length === 0"
            description="暂无附件"
            :image-size="60"
          />
          <ul v-else class="attachment-list">
            <li v-for="attachment in evidence.attachments" :key="attachment.id">
              <span class="attachment-name">{{ attachment.originalName }}</span>
              <span class="attachment-size">{{ formatSize(attachment.size) }}</span>
              <el-button size="small" @click="downloadAttachment(attachment.id)">
                下载
              </el-button>
            </li>
          </ul>
        </section>
      </template>

      <el-empty v-else description="暂无证据" />

      <div v-if="canReview" class="evidence-actions">
        <el-button type="danger" @click="emit('reject')">打回</el-button>
        <el-button type="primary" @click="emit('pass')">通过</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<style scoped>
.evidence-dialog {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.task-info h3,
.evidence-section h3,
.attachments h3 {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--fg-2);
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  color: var(--fg-2);
}

.info-label {
  color: var(--muted);
  font-size: 11px;
}

.evidence-body {
  margin: 0;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  max-height: 260px;
  overflow-y: auto;
}

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.attachment-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  font-size: 12px;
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

.evidence-actions {
  position: sticky;
  bottom: 0;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
  padding: 12px 0;
  background: var(--surface);
  border-top: 1px solid var(--border);
}
</style>
