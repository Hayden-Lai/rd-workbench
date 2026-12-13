<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import FormInput from '../form/FormInput.vue';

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

function removeItem(index: number): void {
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
        <BaseButton type="button" variant="ghost" size="sm" @click="restoreTemplate">
          恢复模板
        </BaseButton>
        <BaseButton type="button" variant="secondary" size="sm" @click="addItem">
          添加一行
        </BaseButton>
      </div>
    </header>

    <p v-if="items.length === 0" class="dod-empty">
      暂无 DoD 条目，请添加或恢复模板
    </p>

    <div v-else class="dod-list">
      <div v-for="(item, index) in items" :key="item.id ?? index" class="dod-item">
        <FormInput
          :model-value="item.deliverable"
          label="交付物"
          placeholder="交付物"
          @update:model-value="updateItem(index, 'deliverable', $event)"
        />
        <FormInput
          :model-value="item.criteria"
          label="验收标准"
          placeholder="验收标准"
          @update:model-value="updateItem(index, 'criteria', $event)"
        />
        <FormInput
          :model-value="item.evidenceReq"
          label="证据要求"
          placeholder="证据要求"
          @update:model-value="updateItem(index, 'evidenceReq', $event)"
        />
        <BaseButton type="button" variant="danger" size="sm" @click="removeItem(index)">
          删除
        </BaseButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.dod-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.dod-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dod-title {
  font-size: 12px;
  font-weight: 600;
}

.dod-actions {
  display: flex;
  gap: 6px;
}

.dod-empty {
  padding: 12px;
  border: 1px dashed var(--border);
  border-radius: var(--r-md);
  color: var(--muted);
  font-size: 11px;
  text-align: center;
}

.dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dod-item {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  gap: 8px;
  align-items: end;
  padding: 9px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}
</style>
