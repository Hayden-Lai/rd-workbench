<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormTextarea from '../../components/form/FormTextarea.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import {
  getParams,
  updateParams,
  type ParamItem,
  type ParamsResponse,
} from '../../api/params';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

const data = ref<ParamsResponse | null>(null);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const edits = reactive<Record<string, string>>({});
const originals = reactive<Record<string, number>>({});
const reason = ref('');
const confirmed = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载参数失败，请稍后重试';
}

function isObjectParam(item: ParamItem): boolean {
  return item.editable === false;
}

function toNumber(value: string): number {
  return Number(value);
}

function paramError(item: ParamItem): string {
  if (isObjectParam(item)) return '';
  const value = toNumber(edits[item.key] ?? '');
  if (!Number.isFinite(value)) return '请输入数字';
  if (item.min !== undefined && value < item.min) {
    return `不能小于 ${item.min}`;
  }
  if (item.max !== undefined && value > item.max) {
    return `不能大于 ${item.max}`;
  }
  if (item.step !== undefined && item.step > 0) {
    const steps = (value - (item.min ?? 0)) / item.step;
    if (Math.abs(steps - Math.round(steps)) > 1e-9) {
      return `需按 ${item.step} 步进`;
    }
  }
  return '';
}

const allParams = computed<ParamItem[]>(
  () => data.value?.groups.flatMap((group) => group.params) ?? [],
);

const changedKeys = computed(() =>
  allParams.value
    .filter((item) => !isObjectParam(item))
    .filter((item) => {
      const original = originals[item.key];
      return (
        original !== undefined &&
        Number.isFinite(toNumber(edits[item.key] ?? '')) &&
        toNumber(edits[item.key] ?? '') !== original
      );
    })
    .map((item) => item.key),
);

const hasInvalid = computed(() =>
  allParams.value.some((item) => paramError(item) !== ''),
);

const canSave = computed(
  () =>
    changedKeys.value.length > 0 &&
    reason.value.trim().length >= 10 &&
    confirmed.value &&
    !hasInvalid.value &&
    !saving.value,
);

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getParams();
    data.value = response;
    for (const item of response.groups.flatMap((group) => group.params)) {
      if (!isObjectParam(item)) {
        edits[item.key] = String(item.value);
        originals[item.key] = Number(item.value);
      }
    }
    if (response.groups.length === 0) {
      data.value = { ...response, groups: [] };
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function save(): Promise<void> {
  if (!canSave.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateParams({
      changes: changedKeys.value.map((key) => ({
        key,
        value: toNumber(edits[key] ?? ''),
      })),
      reason: reason.value.trim(),
      confirm: true,
    });
    toastMessage.value = '保存成功，将于下月生效';
    toastVisible.value = true;
    reason.value = '';
    confirmed.value = false;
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
  <section class="params-view">
    <header class="params-head">
      <div>
        <h1>规则参数</h1>
        <p v-if="data" class="params-subtitle">
          当前生效月份 {{ data.effectiveMonth }} ·
          修改将于 {{ data.nextEffectiveMonth }} 生效
        </p>
      </div>
    </header>

    <BaseError v-if="!canManage" description="无权限配置规则参数（403）" />

    <BaseLoading v-else-if="loading" size="lg" text="参数加载中..." />
    <BaseError v-else-if="error && !data" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!data || data.groups.length === 0" description="暂无参数配置" />

    <template v-else>
      <section
        v-for="group in data.groups"
        :key="group.key"
        class="param-group"
      >
        <h2>{{ group.label }}</h2>
        <div class="param-list">
          <div v-for="item in group.params" :key="item.key" class="param-item">
            <div class="param-meta">
              <span class="param-label">{{ item.label }}</span>
              <span v-if="item.description" class="param-desc">
                {{ item.description }}
              </span>
              <span v-if="item.isWindow" class="param-range">
                范围：{{ item.min ?? '—' }}-{{ item.max ?? '—' }}
                {{ item.unit ?? '' }}
              </span>
            </div>
            <div class="param-control">
              <input
                v-if="!isObjectParam(item)"
                v-model="edits[item.key]"
                type="number"
                :min="item.min"
                :max="item.max"
                :step="item.step"
                :aria-label="item.label"
              />
              <span v-else class="param-static">{{ item.value }}</span>
              <span v-if="item.unit" class="param-unit">{{ item.unit }}</span>
            </div>
            <p v-if="paramError(item)" class="param-error">
              {{ paramError(item) }}
            </p>
          </div>
        </div>
      </section>

      <p v-if="error" class="params-error" role="alert">{{ error }}</p>

      <section v-if="changedKeys.length > 0" class="params-confirm">
        <FormTextarea v-model="reason" label="修改原因" :rows="3" />
        <p v-if="reason.trim().length > 0 && reason.trim().length < 10" class="param-error">
          修改原因至少 10 个字
        </p>
        <label class="confirm-check">
          <input v-model="confirmed" type="checkbox" />
          <span>我确认修改规则参数，将于下月生效</span>
        </label>
        <div class="params-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="!canSave"
            :loading="saving"
            @click="save"
          >
            保存修改
          </BaseButton>
        </div>
      </section>
    </template>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.params-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.params-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.params-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.param-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.param-group h2 {
  font-size: 12px;
  font-weight: 600;
}

.param-list {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.param-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 160px;
  gap: 8px;
  align-items: center;
  padding: 8px 11px;
  border-bottom: 1px solid var(--border);
}

.param-item:last-child {
  border-bottom: 0;
}

.param-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.param-label {
  font-size: 11.5px;
  color: var(--fg);
}

.param-desc,
.param-range {
  font-size: 10px;
  color: var(--muted);
}

.param-control {
  display: flex;
  align-items: center;
  gap: 6px;
}

.param-control input {
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.param-static {
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.param-unit {
  font-size: 10px;
  color: var(--muted);
  white-space: nowrap;
}

.param-error,
.params-error {
  grid-column: 1 / -1;
  font-size: 10px;
  color: var(--state-danger);
}

.params-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  font-size: 11px;
}

.params-confirm {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.confirm-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--fg-2);
}

.params-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
