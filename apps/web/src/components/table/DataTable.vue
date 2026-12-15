<script setup lang="ts">
import { computed } from 'vue';
import BaseLoading from '../base/BaseLoading.vue';

export interface DataTableColumn {
  key: string;
  title: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  formatter?: (row: Record<string, unknown>) => string;
}

export interface DataTableSort {
  key: string;
  order: 'asc' | 'desc';
}

const props = withDefaults(
  defineProps<{
    columns: DataTableColumn[];
    items: Record<string, unknown>[];
    loading?: boolean;
    emptyText?: string;
    sort?: DataTableSort | null;
    rowKey?: string;
  }>(),
  {
    loading: false,
    emptyText: '暂无数据',
    sort: null,
    rowKey: 'id',
  },
);

const emit = defineEmits<{
  'update:sort': [value: DataTableSort];
  'row-click': [row: Record<string, unknown>];
}>();

const isEmpty = computed(() => !props.loading && props.items.length === 0);

function getCellValue(row: Record<string, unknown>, column: DataTableColumn): string {
  const raw = row[column.key];
  if (column.formatter) {
    return column.formatter(row);
  }
  if (raw === null || raw === undefined) {
    return '';
  }
  return String(raw);
}

function getRowKey(row: Record<string, unknown>, index: number): string | number {
  const value = row[props.rowKey];
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  return index;
}

function handleSortClick(column: DataTableColumn) {
  if (!column.sortable) {
    return;
  }
  const current = props.sort;
  if (current && current.key === column.key) {
    const nextOrder: 'asc' | 'desc' = current.order === 'asc' ? 'desc' : 'asc';
    emit('update:sort', { key: column.key, order: nextOrder });
  } else {
    emit('update:sort', { key: column.key, order: 'asc' });
  }
}

function getSortIndicator(column: DataTableColumn): string {
  if (!props.sort || props.sort.key !== column.key) {
    return '';
  }
  return props.sort.order === 'asc' ? '↑' : '↓';
}
</script>

<template>
  <div class="data-table">
    <div v-if="loading" class="data-table-loading">
      <BaseLoading text="加载中..." />
    </div>
    <div v-else-if="isEmpty" class="data-table-empty">
      <p class="data-table-empty-text">{{ emptyText }}</p>
    </div>
    <table v-else class="data-table-table">
      <thead>
        <tr>
          <th
            v-for="column in columns"
            :key="column.key"
            class="data-table-th"
            :class="[
              `data-table-th--${column.align ?? 'left'}`,
              { 'data-table-th--sortable': column.sortable },
            ]"
            :style="column.width ? { width: column.width } : undefined"
            :aria-sort="
              sort && sort.key === column.key
                ? sort.order === 'asc'
                  ? 'ascending'
                  : 'descending'
                : undefined
            "
          >
            <button
              v-if="column.sortable"
              type="button"
              class="data-table-sort-btn"
              @click="handleSortClick(column)"
            >
              <span>{{ column.title }}</span>
              <span class="data-table-sort-indicator" aria-hidden="true">
                {{ getSortIndicator(column) }}
              </span>
            </button>
            <span v-else>{{ column.title }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(row, index) in items"
          :key="getRowKey(row, index)"
          class="data-table-tr"
          @click="emit('row-click', row)"
        >
          <td
            v-for="column in columns"
            :key="column.key"
            class="data-table-td"
            :class="`data-table-td--${column.align ?? 'left'}`"
          >
            {{ getCellValue(row, column) }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.data-table {
  width: 100%;
  min-width: 0;
}

.data-table-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 18px;
}

.data-table-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 18px;
}

.data-table-empty-text {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
}

.data-table-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 12.75px;
  line-height: 1.6;
}

.data-table-th {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--fg-2);
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
}

.data-table-th--center {
  text-align: center;
}

.data-table-th--right {
  text-align: right;
}

.data-table-th--sortable {
  padding: 0;
}

.data-table-sort-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 10px 12px;
  color: inherit;
  font-weight: 600;
  text-align: inherit;
  transition: color var(--motion) var(--ease);
}

.data-table-sort-btn:hover {
  color: var(--accent);
}

.data-table-sort-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  font-size: 11px;
  color: var(--accent);
}

.data-table-tr {
  transition: background var(--motion) var(--ease);
  cursor: pointer;
}

.data-table-tr:hover {
  background: var(--surface-2);
}

.data-table-td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-soft);
  color: var(--fg);
  text-align: left;
}

.data-table-tr:last-child .data-table-td {
  border-bottom: 0;
}

.data-table-td--center {
  text-align: center;
}

.data-table-td--right {
  text-align: right;
}
</style>
