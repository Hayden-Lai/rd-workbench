<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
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
const edits = reactive<Record<string, number | undefined>>({});
const originals = reactive<Record<string, number>>({});
const reason = ref('');
const confirmed = ref(false);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载参数失败，请稍后重试';
}

function isObjectParam(item: ParamItem): boolean {
  return item.editable === false;
}

function precisionOf(item: ParamItem): number {
  return item.step !== undefined && item.step < 1 ? 2 : 0;
}

function paramError(item: ParamItem): string {
  if (isObjectParam(item)) return '';
  const value = edits[item.key];
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return '请输入数字';
  }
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

function asParamItem(row: unknown): ParamItem {
  return row as ParamItem;
}

const allParams = computed<ParamItem[]>(
  () => data.value?.groups.flatMap((group) => group.params) ?? [],
);

const changedKeys = computed(() =>
  allParams.value
    .filter((item) => !isObjectParam(item))
    .filter((item) => {
      const original = originals[item.key];
      const current = edits[item.key];
      return (
        original !== undefined &&
        current !== undefined &&
        Number.isFinite(current) &&
        current !== original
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
        edits[item.key] = Number(item.value);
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
        value: edits[key] ?? 0,
      })),
      reason: reason.value.trim(),
      confirm: true,
    });
    ElMessage.success('保存成功，将于下月生效');
    reason.value = '';
    confirmed.value = false;
    await load();
  } catch (cause) {
    const msg = messageOf(cause);
    error.value = msg;
    ElMessage.error(msg);
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  if (canManage.value) {
    load();
  } else {
    loading.value = false;
  }
});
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

    <el-result
      v-if="!canManage"
      icon="warning"
      title="无权限配置规则参数（403）"
      sub-title="您没有 config.admin 权限"
    />

    <el-skeleton v-else-if="loading" :rows="8" animated class="params-skeleton" />

    <el-result
      v-else-if="error && !data"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="!data || data.groups.length === 0" description="暂无参数配置" />

    <template v-else>
      <section
        v-for="group in data.groups"
        :key="group.key"
        class="param-group"
      >
        <h2>{{ group.label }}</h2>
        <el-table :data="group.params" :show-header="false" size="small">
          <el-table-column label="参数" min-width="220">
            <template #default="{ row }">
              <div class="param-meta">
                <span class="param-label">{{ asParamItem(row).label }}</span>
                <span v-if="asParamItem(row).description" class="param-desc">
                  {{ asParamItem(row).description }}
                </span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="范围" min-width="160">
            <template #default="{ row }">
              <span v-if="asParamItem(row).isWindow" class="param-range">
                范围：{{ asParamItem(row).min ?? '—' }}-{{ asParamItem(row).max ?? '—' }}
                {{ asParamItem(row).unit ?? '' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="值" width="240">
            <template #default="{ row }">
              <div
                v-if="!isObjectParam(asParamItem(row))"
                class="param-control"
                :data-testid="`param-${asParamItem(row).key}`"
              >
                <!-- 不绑定 min/max：Element Plus 会提前截断越界值，导致 paramError 无法展示 -->
                <el-input-number
                  v-model="edits[asParamItem(row).key]"
                  :step="asParamItem(row).step"
                  :precision="precisionOf(asParamItem(row))"
                  size="small"
                  :aria-label="asParamItem(row).label"
                />
                <span v-if="asParamItem(row).unit" class="param-unit">{{ asParamItem(row).unit }}</span>
              </div>
              <el-tag v-else size="small" type="info" class="param-static">
                {{ asParamItem(row).value }}
              </el-tag>
              <div v-if="paramError(asParamItem(row))" class="param-error">
                {{ paramError(asParamItem(row)) }}
              </div>
            </template>
          </el-table-column>
        </el-table>
      </section>

      <el-alert
        v-if="error"
        type="error"
        :title="error"
        show-icon
        class="params-error"
      />

      <section v-if="changedKeys.length > 0" class="params-confirm">
        <label class="params-reason-label" for="params-reason">修改原因</label>
        <el-input
          id="params-reason"
          v-model="reason"
          type="textarea"
          :rows="3"
          placeholder="请输入修改原因（至少 10 个字）"
        />
        <div
          v-if="reason.trim().length > 0 && reason.trim().length < 10"
          class="param-error"
        >
          修改原因至少 10 个字
        </div>
        <el-checkbox v-model="confirmed">
          我确认修改规则参数，将于下月生效
        </el-checkbox>
        <div class="params-actions">
          <el-button
            type="primary"
            size="small"
            :disabled="!canSave"
            :loading="saving"
            @click="save"
          >
            保存修改
          </el-button>
        </div>
      </section>
    </template>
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
  color: var(--fg);
}

.params-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.params-skeleton {
  padding: var(--space-3);
}

.param-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.param-group h2 {
  font-size: 12px;
  font-weight: 600;
  color: var(--fg);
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

.param-desc {
  font-size: 10px;
  color: var(--muted);
}

.param-range {
  font-size: 10px;
  color: var(--muted);
}

.param-control {
  display: flex;
  align-items: center;
  gap: 6px;
}

.param-unit {
  font-size: 10px;
  color: var(--muted);
  white-space: nowrap;
}

.param-static {
  max-width: 100%;
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.param-error,
.params-error {
  font-size: 10px;
  color: var(--state-danger);
}

.params-error {
  margin-top: 8px;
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

.params-reason-label {
  font-size: 11px;
  color: var(--fg);
}

.params-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
