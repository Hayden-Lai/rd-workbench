<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import FormInput from '../../components/form/FormInput.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
  type WorkType,
} from '../../api/work-types';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

const items = ref<WorkType[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);

const formVisible = ref(false);
const editing = ref<WorkType | null>(null);
const form = reactive({
  code: '',
  category: 'A',
  name: '',
  fixedPoints: '',
  defaultDays: '',
  acceptMode: 'sample',
});

const CATEGORY_LABEL: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
  W4: 'W4 类',
};

const categories = computed(() => {
  const grouped = new Map<string, WorkType[]>();
  for (const item of items.value) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, rows]) => ({
      category,
      label: CATEGORY_LABEL[category] ?? category,
      items: rows,
    }));
});

const formInvalid = computed(() => {
  const points = Number(form.fixedPoints);
  const days = Number(form.defaultDays);
  return (
    !form.name.trim() ||
    !Number.isFinite(points) ||
    points < 0 ||
    !Number.isFinite(days) ||
    days < 0.5 ||
    (days * 2) % 1 !== 0 ||
    (editing.value === null &&
      (!form.code.trim() || !form.category.trim()))
  );
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作类型失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    items.value = await listWorkTypes();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editing.value = null;
  form.code = '';
  form.category = 'A';
  form.name = '';
  form.fixedPoints = '';
  form.defaultDays = '';
  form.acceptMode = 'sample';
  formVisible.value = true;
}

function openEdit(item: WorkType): void {
  if (item.isSystem) return;
  editing.value = item;
  form.code = item.code;
  form.category = item.category;
  form.name = item.name;
  form.fixedPoints = String(item.fixedPoints);
  form.defaultDays = String(item.defaultDays);
  form.acceptMode = item.acceptMode;
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (formInvalid.value || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    if (editing.value) {
      await updateWorkType(editing.value.id, {
        name: form.name.trim(),
        fixedPoints: Number(form.fixedPoints),
        defaultDays: Number(form.defaultDays),
        acceptMode: form.acceptMode,
      });
    } else {
      await createWorkType({
        code: form.code.trim().toUpperCase(),
        category: form.category.trim().toUpperCase(),
        name: form.name.trim(),
        fixedPoints: Number(form.fixedPoints),
        defaultDays: Number(form.defaultDays),
        acceptMode: form.acceptMode,
      });
    }
    formVisible.value = false;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function toggleActive(item: WorkType): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    await updateWorkType(item.id, { isActive: !item.isActive });
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function remove(item: WorkType): Promise<void> {
  if (item.isSystem) return;
  const confirmed = await confirmDanger(`确认删除工作类型 ${item.name}？`);
  if (!confirmed) return;
  saving.value = true;
  try {
    await deleteWorkType(item.id);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="work-types-view">
    <header class="work-types-head">
      <div>
        <h1>工作类型与分值</h1>
        <p class="work-types-subtitle">按类别维护工作类型、分值与验收方式</p>
      </div>
      <BaseButton
        v-if="canManage"
        type="button"
        variant="primary"
        size="sm"
        @click="openCreate"
      >
        新增工作类型
      </BaseButton>
    </header>

    <BaseError v-if="!canManage" description="无权限配置工作类型（403）" />

    <BaseLoading v-else-if="loading" size="lg" text="工作类型加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无工作类型" />

    <template v-else>
      <section
        v-for="group in categories"
        :key="group.category"
        class="work-type-group"
      >
        <h2>{{ group.label }}</h2>
        <div class="work-types-table-wrap">
          <table class="work-types-table">
            <thead>
              <tr>
                <th>名称</th>
                <th>类型编码</th>
                <th>分值</th>
                <th>默认人天</th>
                <th>验收方式</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in group.items" :key="item.id">
                <td>{{ item.name }}</td>
                <td class="type-code">{{ item.code }}</td>
                <td>{{ item.fixedPoints }}</td>
                <td>{{ item.defaultDays }}</td>
                <td>{{ item.acceptMode === 'full' ? '全验' : '抽检' }}</td>
                <td>
                  <BaseTag :color="item.isActive ? 'success' : 'default'" size="sm">
                    {{ item.isActive ? '启用' : '停用' }}
                  </BaseTag>
                </td>
                <td class="row-actions">
                  <BaseButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    :disabled="saving"
                    @click="toggleActive(item)"
                  >
                    {{ item.isActive ? '停用' : '启用' }}
                  </BaseButton>
                  <template v-if="!item.isSystem">
                    <BaseButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      :disabled="saving"
                      @click="openEdit(item)"
                    >
                      编辑
                    </BaseButton>
                    <BaseButton
                      type="button"
                      variant="danger"
                      size="sm"
                      :disabled="saving"
                      @click="remove(item)"
                    >
                      删除
                    </BaseButton>
                  </template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <BaseModal
      v-model:visible="formVisible"
      :title="editing ? '编辑工作类型' : '新增工作类型'"
      :footer="false"
    >
      <form class="work-type-form" @submit.prevent="submitForm">
        <FormInput
          v-model="form.code"
          label="类型编码"
          :disabled="editing !== null"
          required
        />
        <FormInput
          v-model="form.category"
          label="类别"
          :disabled="editing !== null"
          required
        />
        <FormInput v-model="form.name" label="名称" required />
        <FormInput v-model="form.fixedPoints" label="分值" type="number" required />
        <FormInput v-model="form.defaultDays" label="默认人天" type="number" required />
        <label class="native-label">
          <span>验收方式</span>
          <select v-model="form.acceptMode">
            <option value="sample">抽检</option>
            <option value="full">全验</option>
          </select>
        </label>
        <div class="work-type-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="formVisible = false">
            取消
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="sm"
            :disabled="formInvalid || saving"
            :loading="saving"
          >
            保存
          </BaseButton>
        </div>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.work-types-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.work-types-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.work-types-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.work-types-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.work-type-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.work-type-group h2 {
  font-size: 12px;
  font-weight: 600;
}

.work-types-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.work-types-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.work-types-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.work-types-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.work-types-table tr:last-child td {
  border-bottom: 0;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.row-actions {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.work-type-form {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.native-label select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.work-type-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>
