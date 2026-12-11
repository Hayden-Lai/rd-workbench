<script setup lang="ts">
import { computed } from 'vue';

defineOptions({ name: 'TablePagination' });

const props = withDefaults(
  defineProps<{
    page: number;
    pageSize: number;
    total: number;
    pageSizeOptions?: number[];
  }>(),
  {
    pageSizeOptions: () => [10, 20, 50, 100],
  },
);

const emit = defineEmits<{
  'update:page': [value: number];
  'update:pageSize': [value: number];
}>();

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));

const isFirstPage = computed(() => props.page <= 1);
const isLastPage = computed(() => props.page >= totalPages.value);

const pageNumbers = computed(() => {
  const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [];
  const total = totalPages.value;
  const current = props.page;

  if (total <= 7) {
    for (let i = 1; i <= total; i += 1) {
      pages.push(i);
    }
    return pages;
  }

  pages.push(1);

  if (current > 4) {
    pages.push('ellipsis-left');
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i += 1) {
    pages.push(i);
  }

  if (current < total - 3) {
    pages.push('ellipsis-right');
  }

  pages.push(total);

  return pages;
});

function goToPage(page: number) {
  if (page < 1 || page > totalPages.value || page === props.page) {
    return;
  }
  emit('update:page', page);
}

function goToPrevious() {
  if (!isFirstPage.value) {
    emit('update:page', props.page - 1);
  }
}

function goToNext() {
  if (!isLastPage.value) {
    emit('update:page', props.page + 1);
  }
}

function handlePageSizeChange(event: Event) {
  const target = event.target as HTMLSelectElement;
  const value = Number(target.value);
  if (!Number.isFinite(value) || value <= 0) {
    return;
  }
  emit('update:pageSize', value);
}
</script>

<template>
  <div class="pagination">
    <span class="pagination-total">共 {{ total }} 条</span>

    <div class="pagination-controls">
      <button
        type="button"
        class="pagination-btn"
        :disabled="isFirstPage"
        aria-label="上一页"
        @click="goToPrevious"
      >
        <svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </button>

      <template v-for="item in pageNumbers" :key="item">
        <span v-if="item === 'ellipsis-left' || item === 'ellipsis-right'" class="pagination-ellipsis">
          …
        </span>
        <button
          v-else
          type="button"
          class="pagination-btn pagination-btn--page"
          :class="{ 'pagination-btn--active': item === page }"
          :aria-current="item === page ? 'page' : undefined"
          @click="goToPage(item)"
        >
          {{ item }}
        </button>
      </template>

      <button
        type="button"
        class="pagination-btn"
        :disabled="isLastPage"
        aria-label="下一页"
        @click="goToNext"
      >
        <svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </div>

    <label class="pagination-size">
      <span class="pagination-size-label">每页</span>
      <select
        class="pagination-select"
        :value="pageSize"
        aria-label="每页条数"
        @change="handlePageSizeChange"
      >
        <option v-for="option in pageSizeOptions" :key="option" :value="option">
          {{ option }} 条
        </option>
      </select>
    </label>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--muted);
}

.pagination-total {
  white-space: nowrap;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 4px;
}

.pagination-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  font-size: 12px;
  transition:
    background var(--motion) var(--ease),
    border-color var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.pagination-btn:hover:not(:disabled) {
  background: var(--surface-2);
  border-color: var(--border-strong);
  color: var(--fg);
}

.pagination-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
  pointer-events: none;
}

.pagination-btn--page {
  min-width: 28px;
}

.pagination-btn--active {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--accent-on);
}

.pagination-btn--active:hover:not(:disabled) {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
  color: var(--accent-on);
}

.pagination-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  color: var(--muted);
}

.pagination-size {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.pagination-size-label {
  font-size: 12px;
}

.pagination-select {
  height: 28px;
  padding: 0 6px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg);
  font-size: 12px;
}
</style>
