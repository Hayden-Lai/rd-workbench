<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
  type AiProviderInput,
} from '../../api/ai';

const providers = ref<AiProvider[]>([]);
const models = ref<AiModel[]>([]);
const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const masterEnabled = ref(false);
const saving = ref(false);
const formVisible = ref(false);
const editing = ref<AiProvider | null>(null);
const testing = reactive<Record<string, boolean>>({});
const testResults = reactive<Record<string, string>>({});

const form = reactive({
  name: '',
  protocol: 'openai',
  baseUrl: '',
  apiKey: '',
  timeoutMs: '30000',
  retries: '2',
});

const configured = computed(
  () => providers.value.filter((provider) => provider.apiKey !== '****'),
);

const providersWithoutKey = computed(() =>
  providers.value.filter((provider) => provider.apiKey === '****'),
);

const providersWithResults = computed(() =>
  providers.value.filter((provider) => Boolean(testResults[provider.id])),
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAiProviderValue(value: unknown): value is AiProvider {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.protocol === 'string' &&
    typeof value.baseUrl === 'string' &&
    typeof value.apiKey === 'string' &&
    typeof value.timeoutMs === 'number' &&
    typeof value.retries === 'number' &&
    typeof value.enabled === 'boolean'
  );
}

function isAiModelValue(value: unknown): value is AiModel {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.providerId === 'string' &&
    typeof value.modelId === 'string' &&
    typeof value.capability === 'string' &&
    typeof value.contextWindow === 'number' &&
    typeof value.isDefault === 'boolean'
  );
}

function providerId(row: unknown): string {
  return isAiProviderValue(row) ? row.id : '';
}

function providerEnabled(row: unknown): boolean {
  return isAiProviderValue(row) && row.enabled;
}

function providerApiKey(row: unknown): string {
  return isAiProviderValue(row) ? row.apiKey : '';
}

function providerTimeout(row: unknown): number {
  return isAiProviderValue(row) ? row.timeoutMs : 0;
}

function protocolLabel(row: unknown): string {
  if (!isAiProviderValue(row)) return '';
  return row.protocol === 'openai' ? 'openai-compatible' : row.protocol;
}

function formatContext(value: number): string {
  return value >= 1000000 ? `${value / 1000000}M` : `${value}`;
}

function modelContextText(row: unknown): string {
  return isAiModelValue(row) ? formatContext(row.contextWindow) : '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载 AI 设置失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    providers.value = await listProviders();
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = messageOf(cause);
    }
    loading.value = false;
    return;
  }
  try {
    models.value = await listModels();
  } catch {
    models.value = [];
  }
  try {
    const routes = await listRoutes();
    masterEnabled.value =
      routes.find((route) => route.feature === 'suggestions')?.enabled ?? false;
  } catch {
    masterEnabled.value = false;
  }
  loading.value = false;
}

async function toggleMaster(next: boolean): Promise<void> {
  const previous = masterEnabled.value;
  masterEnabled.value = next;
  try {
    await updateRoute('suggestions', next);
    ElMessage.success(next ? 'AI 总开关已开启' : 'AI 总开关已关闭');
  } catch (cause) {
    masterEnabled.value = previous;
    error.value = messageOf(cause);
  }
}

function openCreate(): void {
  editing.value = null;
  form.name = '';
  form.protocol = 'openai';
  form.baseUrl = '';
  form.apiKey = '';
  form.timeoutMs = '30000';
  form.retries = '2';
  formVisible.value = true;
}

function openEdit(row: unknown): void {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  editing.value = provider;
  form.name = provider.name;
  form.protocol = provider.protocol;
  form.baseUrl = provider.baseUrl;
  form.apiKey = '';
  form.timeoutMs = String(provider.timeoutMs);
  form.retries = String(provider.retries);
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (!form.name.trim() || !form.baseUrl.trim() || saving.value) return;
  if (!editing.value && !form.apiKey.trim()) return;
  saving.value = true;
  try {
    const payload: AiProviderInput = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      timeoutMs: Number(form.timeoutMs),
      retries: Number(form.retries),
    };
    const apiKey = form.apiKey.trim();
    if (apiKey) {
      payload.apiKey = apiKey;
    }
    if (editing.value) {
      await updateProvider(editing.value.id, payload);
    } else {
      await createProvider(payload);
    }
    formVisible.value = false;
    ElMessage.success('已保存');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    saving.value = false;
  }
}

async function toggleProvider(row: unknown): Promise<void> {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  if (provider.apiKey === '****') return;
  try {
    await updateProvider(provider.id, {
      name: provider.name,
      protocol: provider.protocol,
      baseUrl: provider.baseUrl,
      timeoutMs: provider.timeoutMs,
      retries: provider.retries,
      enabled: !provider.enabled,
    });
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function runTest(row: unknown): Promise<void> {
  if (!isAiProviderValue(row)) return;
  const provider = row;
  if (testing[provider.id]) return;
  testing[provider.id] = true;
  testResults[provider.id] = '';
  try {
    const result = await testProvider(provider.id);
    testResults[provider.id] = result.success
      ? `成功，耗时 ${result.latencyMs} ms`
      : `失败：${result.message ?? '连接失败'}`;
  } catch (cause) {
    testResults[provider.id] = `失败：${messageOf(cause)}`;
  } finally {
    testing[provider.id] = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="ai-settings">
    <header class="ai-head">
      <div>
        <h1>AI 设置</h1>
        <p class="ai-subtitle">服务商、模型与功能开关</p>
      </div>
      <el-button type="primary" @click="openCreate">
        新增服务商
      </el-button>
    </header>

    <el-alert
      v-if="forbidden"
      type="error"
      :closable="false"
      title="无权限访问 AI 设置（403）"
    />

    <el-skeleton v-else-if="loading" :rows="5" animated />

    <el-alert
      v-else-if="error && providers.length === 0"
      type="error"
      :closable="false"
      :title="error"
    >
      <el-button size="small" @click="load">重试</el-button>
    </el-alert>

    <el-empty
      v-else-if="providers.length === 0"
      description="未配置服务商，请先添加"
    />

    <template v-else>
      <section class="ai-panel">
        <div class="ai-master-row">
          <el-switch v-model="masterEnabled" @change="toggleMaster" />
          <span>AI 功能总开关（默认关闭）</span>
        </div>
        <el-alert
          v-if="error"
          type="error"
          :closable="false"
          :title="error"
          class="ai-inline-error"
        />
      </section>

      <section class="ai-panel ai-providers">
        <el-table :data="providers" size="small" class="provider-table">
          <el-table-column prop="name" label="名称" min-width="120" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag
                :type="providerEnabled(row) ? 'success' : 'info'"
                size="small"
              >
                {{ providerEnabled(row) ? '已启用' : '未启用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="协议" width="160">
            <template #default="{ row }">
              {{ protocolLabel(row) }}
            </template>
          </el-table-column>
          <el-table-column
            prop="baseUrl"
            label="Base URL"
            min-width="180"
            show-overflow-tooltip
          />
          <el-table-column
            prop="apiKey"
            label="Key"
            width="120"
            show-overflow-tooltip
          />
          <el-table-column label="超时" width="100">
            <template #default="{ row }">
              {{ providerTimeout(row) }}ms
            </template>
          </el-table-column>
          <el-table-column prop="retries" label="重试" width="80" />
          <el-table-column label="操作" width="250">
            <template #default="{ row }">
              <el-button
                size="small"
                :disabled="providerApiKey(row) === '****'"
                @click="toggleProvider(row)"
              >
                {{ providerEnabled(row) ? '停用' : '启用' }}
              </el-button>
              <el-button size="small" @click="openEdit(row)">
                编辑
              </el-button>
              <el-button
                size="small"
                type="primary"
                :loading="testing[providerId(row)] ?? false"
                :disabled="testing[providerId(row)] ?? false"
                @click="runTest(row)"
              >
                测试连接
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <p
          v-for="provider in providersWithoutKey"
          :key="`hint-${provider.id}`"
          class="provider-hint"
        >
          未配置 Key，不可启用
        </p>
        <p
          v-for="provider in providersWithResults"
          :key="`test-${provider.id}`"
          class="provider-test"
        >
          {{ provider.name }} · {{ testResults[provider.id] }}
        </p>
      </section>

      <section v-if="models.length > 0" class="ai-panel">
        <h2>模型</h2>
        <el-table :data="models" size="small" class="model-table">
          <el-table-column prop="modelId" label="模型 ID" />
          <el-table-column label="上下文">
            <template #default="{ row }">
              {{ modelContextText(row) }}
            </template>
          </el-table-column>
        </el-table>
      </section>

      <p class="ai-note">
        已配置服务商 {{ configured.length }} 个；总开关关闭时建议仅走规则引擎。
      </p>
    </template>

    <el-dialog
      v-model="formVisible"
      :title="editing ? '编辑服务商' : '新增服务商'"
      width="480px"
    >
      <el-form label-width="90px" @submit.prevent="submitForm">
        <el-form-item label="名称" required>
          <el-input
            v-model="form.name"
            placeholder="请输入名称"
          />
        </el-form-item>
        <el-form-item label="协议" required>
          <el-select v-model="form.protocol" placeholder="请选择协议">
            <el-option label="openai-compatible" value="openai" />
            <el-option label="anthropic" value="anthropic" />
          </el-select>
        </el-form-item>
        <el-form-item label="Base URL" required>
          <el-input
            v-model="form.baseUrl"
            placeholder="请输入 Base URL"
          />
        </el-form-item>
        <el-form-item label="API Key" :required="editing === null">
          <el-input
            v-model="form.apiKey"
            type="password"
            show-password
            :placeholder="editing ? editing.apiKey : '请输入 API Key'"
          />
        </el-form-item>
        <el-form-item label="超时（ms）">
          <el-input
            v-model="form.timeoutMs"
            type="number"
            placeholder="超时（ms）"
          />
        </el-form-item>
        <el-form-item label="重试次数">
          <el-input
            v-model="form.retries"
            type="number"
            placeholder="重试次数"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="ai-dialog-actions">
          <el-button @click="formVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="saving"
            :disabled="saving"
            @click="submitForm"
          >
            保存
          </el-button>
        </div>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.ai-settings {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ai-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.ai-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.ai-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.ai-panel {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.ai-providers {
  padding: 0;
  overflow: hidden;
}

.ai-master-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--fg);
}

.ai-inline-error {
  margin-top: 10px;
}

.provider-table,
.model-table {
  width: 100%;
}

.provider-hint {
  margin: 8px 0 0 16px;
  font-size: 10.5px;
  color: var(--state-warning);
}

.provider-test {
  margin: 4px 0 12px 16px;
  font-size: 10.5px;
  color: var(--muted);
}

.ai-models h2 {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
}

.ai-note {
  font-size: 10.5px;
  color: var(--muted);
}

.ai-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
