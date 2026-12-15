<script setup lang="ts">
import { computed } from 'vue';
import { confirmDanger } from '../../utils/confirm';

export interface DodItem {
  id?: string;
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: DodItem[];
    template?: Array<{ deliverable: string; criteria: string; evidenceReq: string }>;
  }>(),
  { template: () => [] },
);

const emit = defineEmits<{
  'update:modelValue': [value: DodItem[]];
}>();

const items = computed(() => props.modelValue);

function updateItem(
  index: number,
  key: 'deliverable' | 'criteria' | 'evidenceReq',
  value: string,
): void {
  const next = items.value.map((item, itemIndex) =>
    itemIndex === index ? { ...item, [key]: value } : item,
  );
  emit('update:modelValue', next);
}

function addItem(): void {
  emit('update:modelValue', [
    ...items.value,
    { deliverable: '', criteria: '', evidenceReq: '' },
  ]);
}

async function removeItem(index: number): Promise<void> {
  const confirmed = await confirmDanger('确认删除该 DoD 条目？', {
    title: '删除确认',
    confirmText: '删除',
    cancelText: '取消',
  });
  if (!confirmed) {
    return;
  }
  emit(
    'update:modelValue',
    items.value.filter((_, itemIndex) => itemIndex !== index),
  );
}

function restoreTemplate(): void {
  emit(
    'update:modelValue',
    props.template.map((item) => ({
      deliverable: item.deliverable,
      criteria: item.criteria,
      evidenceReq: item.evidenceReq,
    })),
  );
}
</script>

<template>
  <section class="dod-editor">
    <header class="dod-head">
      <span class="dod-title">DoD 验收标准</span>
      <div class="dod-actions">
        <el-button size="small" @click="restoreTemplate">恢复模板</el-button>
        <el-button size="small" @click="addItem">添加一行</el-button>
      </div>
    </header>

    <el-empty
      v-if="items.length === 0"
      description="暂无 DoD 条目，请添加或恢复模板"
      :image-size="60"
    />

    <div v-else class="dod-list">
      <div v-for="(item, index) in items" :key="item.id ?? index" class="dod-item">
        <el-form-item label="交付物" class="dod-form-item">
          <el-input
            :model-value="item.deliverable"
            placeholder="交付物"
            @update:model-value="updateItem(index, 'deliverable', $event)"
          />
        </el-form-item>
        <el-form-item label="验收标准" class="dod-form-item">
          <el-input
            :model-value="item.criteria"
            placeholder="验收标准"
            @update:model-value="updateItem(index, 'criteria', $event)"
          />
        </el-form-item>
        <el-form-item label="证据要求" class="dod-form-item">
          <el-input
            :model-value="item.evidenceReq"
            placeholder="证据要求"
            @update:model-value="updateItem(index, 'evidenceReq', $event)"
          />
        </el-form-item>
        <el-button type="danger" text @click="removeItem(index)">删除</el-button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.dod-editor {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.dod-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.dod-title {
  font-size: var(--text-sm);
  font-weight: 600;
}

.dod-actions {
  display: flex;
  gap: var(--space-2);
}

.dod-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.dod-item {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  gap: var(--space-2);
  align-items: end;
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.dod-form-item {
  margin-bottom: 0;
}
</style>
