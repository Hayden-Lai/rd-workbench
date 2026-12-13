<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import { ApiError, postForm } from '../../api/client';

export interface Attachment {
  id: number;
  originalName: string;
  size: number;
  mime: string;
}

const props = withDefaults(
  defineProps<{
    taskId: string;
    accept?: string;
    maxSize?: number;
  }>(),
  {
    accept:
      '.jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar,.7z,.mp4,.avi,.mov',
    maxSize: 20 * 1024 * 1024,
  },
);

const emit = defineEmits<{
  uploaded: [attachment: Attachment];
}>();

const files = ref<File[]>([]);
const error = ref('');
const uploading = ref(false);

const acceptExtensions = computed(() =>
  props.accept
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.startsWith('.')),
);

function extensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index).toLowerCase() : '';
}

function formatSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function onSelect(event: Event): void {
  error.value = '';
  const input = event.target as HTMLInputElement;
  const selected = Array.from(input.files ?? []);
  const valid: File[] = [];
  for (const file of selected) {
    if (
      acceptExtensions.value.length > 0 &&
      !acceptExtensions.value.includes(extensionOf(file.name))
    ) {
      error.value = '文件类型不支持';
      continue;
    }
    if (file.size > props.maxSize) {
      error.value = '文件大小超过限制';
      continue;
    }
    valid.push(file);
  }
  files.value = valid;
  input.value = '';
}

async function upload(): Promise<void> {
  if (files.value.length === 0 || uploading.value) return;
  uploading.value = true;
  error.value = '';
  try {
    for (const file of files.value) {
      const formData = new FormData();
      formData.append('owner_type', 'task');
      formData.append('owner_id', props.taskId);
      formData.append('file', file);
      const record = await postForm<{
        id: number;
        original_name: string;
        size: number;
        mime: string;
      }>('/files/upload', formData);
      emit('uploaded', {
        id: record.id,
        originalName: record.original_name,
        size: record.size,
        mime: record.mime,
      });
    }
    files.value = [];
  } catch (cause) {
    error.value = cause instanceof ApiError ? cause.message : '上传失败，请稍后重试';
  } finally {
    uploading.value = false;
  }
}
</script>

<template>
  <section class="file-uploader">
    <header class="file-uploader-head">
      <h2>附件</h2>
      <span class="file-uploader-limit">单文件上限 {{ formatSize(maxSize) }}</span>
    </header>

    <input
      type="file"
      multiple
      :accept="accept"
      class="file-input"
      data-testid="file-input"
      @change="onSelect"
    />

    <p v-if="error" class="file-error" role="alert">{{ error }}</p>

    <ul v-if="files.length > 0" class="file-list">
      <li v-for="file in files" :key="file.name">
        <span class="file-name">{{ file.name }}</span>
        <span class="file-size">{{ formatSize(file.size) }}</span>
      </li>
    </ul>

    <div class="file-actions">
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="files.length === 0 || uploading"
        :loading="uploading"
        @click="upload"
      >
        上传
      </BaseButton>
    </div>
  </section>
</template>

<style scoped>
.file-uploader {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.file-uploader-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.file-uploader-head h2 {
  font-size: 12px;
  font-weight: 600;
}

.file-uploader-limit {
  font-size: 10px;
  color: var(--muted);
}

.file-input {
  font-size: 11px;
  color: var(--muted);
}

.file-error {
  padding: 6px 9px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-sm);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 10.5px;
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.file-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface-2);
  font-size: 10.5px;
}

.file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-size {
  color: var(--muted);
  flex-shrink: 0;
}

.file-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
