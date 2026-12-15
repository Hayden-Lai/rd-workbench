<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  deleteProjectAttachment,
  downloadProjectAttachment,
  listProjectAttachments,
  uploadProjectAttachment,
  type ProjectAttachment,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';

const props = defineProps<{
  projectId: string | number;
}>();

const loading = ref(true);
const error = ref('');
const attachments = ref<ProjectAttachment[]>([]);
const canUpload = ref(false);
const uploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const allowedExtensions = [
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.pdf',
  '.txt',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.mp4',
  '.zip',
];

const accept = allowedExtensions.join(',');

function messageOf(cause: unknown, fallback: string): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function formatSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toProjectAttachment(value: unknown): ProjectAttachment | null {
  if (!isRecord(value)) return null;

  const {
    id,
    original_name,
    mime,
    size,
    uploaded_by,
    uploaded_by_name,
    created_at,
  } = value;

  if (
    typeof id !== 'number' ||
    typeof original_name !== 'string' ||
    typeof mime !== 'string' ||
    typeof size !== 'number' ||
    typeof uploaded_by !== 'number' ||
    typeof uploaded_by_name !== 'string' ||
    typeof created_at !== 'string'
  ) {
    return null;
  }

  return {
    id,
    original_name,
    mime,
    size,
    uploaded_by,
    uploaded_by_name,
    created_at,
  };
}

async function applyResponse(): Promise<void> {
  const response = await listProjectAttachments(props.projectId);
  attachments.value = response.items;
  canUpload.value = response.can_upload;
}

async function loadInitial(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    await applyResponse();
  } catch (cause) {
    error.value = messageOf(cause, '加载附件失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

async function refresh(): Promise<void> {
  error.value = '';
  try {
    await applyResponse();
  } catch (cause) {
    error.value = messageOf(cause, '刷新附件列表失败，请稍后重试');
    ElMessage.error(error.value);
  }
}

function openFilePicker(): void {
  if (uploading.value || !canUpload.value) return;
  fileInput.value?.click();
}

async function handleFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploading.value) return;

  uploading.value = true;
  let uploaded = false;
  try {
    await uploadProjectAttachment(props.projectId, file);
    ElMessage.success('附件已上传');
    uploaded = true;
  } catch (cause) {
    ElMessage.error(messageOf(cause, '上传附件失败，请稍后重试'));
  } finally {
    uploading.value = false;
  }

  if (uploaded) {
    await refresh();
  }
}

async function handleDelete(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;

  const ok = await confirmDanger(
    `确认删除附件「${attachment.original_name}」？删除后不可恢复。`,
    { title: '删除附件', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProjectAttachment(props.projectId, attachment.id);
    ElMessage.success('附件已删除');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除附件失败，请稍后重试'));
    return;
  }

  await refresh();
}

async function handleDownload(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;

  try {
    await downloadProjectAttachment(props.projectId, attachment.id);
  } catch (cause) {
    ElMessage.error(messageOf(cause, '下载附件失败，请稍后重试'));
  }
}

onMounted(() => {
  void loadInitial();
});
</script>

<template>
  <section class="project-attachments">
    <div class="project-attachments-head">
      <el-button
        v-if="canUpload"
        type="primary"
        :loading="uploading"
        :disabled="uploading"
        data-testid="attachment-upload"
        @click="openFilePicker"
      >
        上传附件
      </el-button>
      <input
        ref="fileInput"
        type="file"
        :accept="accept"
        class="project-attachment-file-input"
        data-testid="attachment-file-input"
        aria-hidden="true"
        tabindex="-1"
        @change="handleFileChange"
      />
      <p class="project-attachments-tip">
        支持图片、PDF、Office 文档、TXT、ZIP、MP4；普通文件不超过 20MB，视频不超过 100MB
      </p>
    </div>

    <el-skeleton v-if="loading" :rows="4" animated />

    <div v-else-if="error" class="project-attachments-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="loadInitial">重试</el-button>
    </div>

    <el-empty
      v-else-if="attachments.length === 0"
      description="暂无附件"
      class="project-attachments-empty"
    />

    <el-table
      v-else
      :data="attachments"
      class="project-attachment-table"
      data-testid="project-attachment-table"
    >
      <el-table-column
        prop="original_name"
        label="文件名"
        min-width="220"
        show-overflow-tooltip
      />
      <el-table-column label="大小" width="100">
        <template #default="{ row }">
          {{ formatSize(row.size) }}
        </template>
      </el-table-column>
      <el-table-column prop="uploaded_by_name" label="上传人" width="120" />
      <el-table-column label="上传时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <div class="project-attachment-actions">
            <el-button
              link
              type="primary"
              size="small"
              data-testid="attachment-download"
              @click="handleDownload(row)"
            >
              下载
            </el-button>
            <el-button
              v-if="canUpload"
              link
              type="danger"
              size="small"
              data-testid="attachment-delete"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>

<style scoped>
.project-attachments {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-attachments-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.project-attachment-file-input {
  display: none;
}

.project-attachments-tip {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-attachments-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-attachments-empty {
  margin: 0;
}

.project-attachment-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.project-attachments :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-attachments :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}
</style>

