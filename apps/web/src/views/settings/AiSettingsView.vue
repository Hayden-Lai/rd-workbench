<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormInput from '../../components/form/FormInput.vue';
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
} from '../../api/ai';

const providers = ref<AiProvider[]>([]);
const models = ref<AiModel[]>([]);
const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const masterEnabled = ref(false);
const saving = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');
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

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
}

async function toggleMaster(event: Event): Promise<void> {
  const next = (event.target as HTMLInputElement).checked;
  const previous = masterEnabled.value;
  masterEnabled.value = next;
  try {
    await updateRoute('suggestions', next);
    notify(next ? 'AI 总开关已开启' : 'AI 总开关已关闭');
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

function openEdit(provider: AiProvider): void {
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
  error.value = '';
  try {
    const payload = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      timeoutMs: Number(form.timeoutMs),
      retries: Number(form.retries),
      ...(!editing.value && form.apiKey ? { apiKey: form.apiKey } : {}),
      ...(editing.value && form.apiKey ? { apiKey: form.apiKey } : {}),
    };
    if (editing.value) {
      await updateProvider(editing.value.id, payload);
    } else {
      await createProvider(payload);
    }
    formVisible.value = false;
    notify('已保存');
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function toggleProvider(provider: AiProvider): Promise<void> {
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
    error.value = messageOf(cause);
  }
}

async function runTest(provider: AiProvider): Promise<void> {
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

function formatContext(value: number): string {
  return value >= 1000000 ? `${value / 1000000}M` : `${value}`;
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
      <BaseButton variant="primary" size="sm" @click="openCreate">
        新增服务商
      </BaseButton>
    </header>

    <BaseError v-if="forbidden" description="无权限访问 AI 设置（403）" />
    <BaseLoading v-else-if="loading" size="lg" text="AI 设置加载中..." />
    <BaseError v-else-if="error && providers.length === 0" retryable :description="error" @retry="load" />

    <template v-else>
      <section class="ai-master">
        <label class="ai-switch">
          <input
            type="checkbox"
            :checked="masterEnabled"
            @change="toggleMaster"
          />
          <span>AI 功能总开关（默认关闭）</span>
        </label>
      </section>

      <p v-if="error" class="ai-error" role="alert">{{ error }}</p>

      <BaseEmpty v-if="providers.length === 0" description="未配置服务商，请先添加" />

      <section v-else class="ai-providers">
        <article
          v-for="provider in providers"
          :key="provider.id"
          class="provider-card"
        >
          <div class="provider-head">
            <strong>{{ provider.name }}</strong>
            <BaseTag :color="provider.enabled ? 'success' : 'default'" size="sm">
              {{ provider.enabled ? '已启用' : '未启用' }}
            </BaseTag>
          </div>
          <p class="provider-meta">
            协议 {{ provider.protocol }} · {{ provider.baseUrl }}
          </p>
          <p class="provider-meta">
            Key {{ provider.apiKey }} · 超时 {{ provider.timeoutMs }}ms · 重试
            {{ provider.retries }}
          </p>
          <p v-if="provider.apiKey === '****'" class="provider-hint">
            未配置 Key，不可启用
          </p>
          <div class="provider-actions">
            <BaseButton
              variant="secondary"
              size="sm"
              :disabled="provider.apiKey === '****'"
              @click="toggleProvider(provider)"
            >
              {{ provider.enabled ? '停用' : '启用' }}
            </BaseButton>
            <BaseButton variant="secondary" size="sm" @click="openEdit(provider)">
              编辑
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              :loading="testing[provider.id] ?? false"
              :disabled="testing[provider.id] ?? false"
              @click="runTest(provider)"
            >
              测试连接
            </BaseButton>
          </div>
          <p v-if="testResults[provider.id]" class="provider-test">
            {{ testResults[provider.id] }}
          </p>
        </article>
      </section>

      <section v-if="models.length > 0" class="ai-models">
        <h2>模型</h2>
        <ul>
          <li v-for="model in models" :key="model.id">
            {{ model.modelId }} · {{ formatContext(model.contextWindow) }} 上下文
          </li>
        </ul>
      </section>

      <p class="ai-note">
        已配置服务商 {{ configured.length }} 个；总开关关闭时建议仅走规则引擎。
      </p>
    </template>

    <BaseModal
      v-model:visible="formVisible"
      :title="editing ? '编辑服务商' : '新增服务商'"
      :footer="false"
    >
      <form class="ai-form" @submit.prevent="submitForm">
        <FormInput v-model="form.name" label="名称" required />
        <label class="native-label">
          <span>协议</span>
          <select v-model="form.protocol">
            <option value="openai">openai-compatible</option>
            <option value="anthropic">anthropic</option>
          </select>
        </label>
        <FormInput v-model="form.baseUrl" label="Base URL" required />
        <FormInput
          v-model="form.apiKey"
          label="API Key"
          type="password"
          :placeholder="editing?.apiKey ?? ''"
          :required="editing === null"
        />
        <FormInput v-model="form.timeoutMs" label="超时（ms）" type="number" />
        <FormInput v-model="form.retries" label="重试次数" type="number" />
        <div class="ai-form-actions">
          <BaseButton variant="secondary" size="sm" @click="formVisible = false">
            取消
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="sm"
            :loading="saving"
            :disabled="saving"
          >
            保存
          </BaseButton>
        </div>
      </form>
    </BaseModal>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.ai-settings {
  display: flex;
  flex-direction: column;
  gap: 11px;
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

.ai-master,
.provider-card,
.ai-models {
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.ai-switch {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--fg);
}

.ai-providers {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.provider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.provider-meta,
.provider-hint,
.provider-test,
.ai-note {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.provider-hint {
  color: var(--state-warning);
}

.provider-actions {
  display: flex;
  gap: 6px;
  margin-top: 7px;
  flex-wrap: wrap;
}

.ai-models h2 {
  font-size: 12px;
  font-weight: 600;
}

.ai-models ul {
  margin: 5px 0 0;
  padding-left: 16px;
  font-size: 11px;
  color: var(--fg-2);
}

.ai-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.ai-form {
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

.ai-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>
