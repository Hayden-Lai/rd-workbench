<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  getInitStatus,
  resetBaseline,
  runInit,
  type InitStatus,
} from '../../api/init';

const sessionStore = useSessionStore();
const status = ref<InitStatus | null>(null);
const loading = ref(true);
const submitting = ref(false);
const error = ref('');
const toastVisible = ref(false);
const toastMessage = ref('');

const isBoss = computed(() => sessionStore.roles.includes('boss'));

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载初始化状态失败，请稍后重试';
}

function isAlreadyInitialized(cause: unknown): boolean {
  return (
    cause instanceof ApiError &&
    (cause.status === 409 || cause.code === 'CONFLICT_DUPLICATE')
  );
}

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    status.value = await getInitStatus();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function initialize(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await runInit();
    notify('初始化已完成');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      notify('初始化已执行，无需重复操作');
      await load();
    } else {
      error.value = messageOf(cause);
    }
  } finally {
    submitting.value = false;
  }
}

async function reset(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await resetBaseline();
    notify('已恢复默认');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      notify('初始化已执行，无需重复操作');
      await load();
    } else {
      error.value = messageOf(cause);
    }
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="init-view">
    <header class="init-head">
      <h1>初始化模板</h1>
      <p class="init-subtitle">首次上线基线与默认数据</p>
    </header>

    <BaseLoading v-if="loading" size="lg" text="初始化状态加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!isBoss" description="仅 BOSS 可执行初始化" />

    <template v-else-if="status">
      <section v-if="!status.initialized" class="init-card">
        <h2>初始化向导</h2>
        <p class="init-desc">
          首次上线必须由 BOSS 执行初始化，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历；DoD 模板；通知模板；建议规则；可选示例月度计划/结算。
        </p>
        <div class="init-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :loading="submitting"
            :disabled="submitting"
            @click="initialize"
          >
            开始初始化
          </BaseButton>
        </div>
      </section>

      <section v-else class="init-card">
        <h2>基线信息</h2>
        <dl class="init-fields">
          <div><dt>基线版本</dt><dd>{{ status.baselineVersion ?? '—' }}</dd></div>
          <div><dt>初始化时间</dt><dd>{{ status.initializedAt ?? '—' }}</dd></div>
          <div><dt>初始化人</dt><dd>{{ status.initializedBy ?? '—' }}</dd></div>
        </dl>
        <p class="init-desc">
          恢复默认将生成新版本基线，不影响已有业务数据。
        </p>
        <div class="init-actions">
          <BaseButton
            type="button"
            variant="secondary"
            size="sm"
            :loading="submitting"
            :disabled="submitting"
            @click="reset"
          >
            恢复默认（生成新版本）
          </BaseButton>
        </div>
      </section>
    </template>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.init-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.init-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.init-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.init-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.init-card h2 {
  font-size: 13px;
  font-weight: 600;
}

.init-desc {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.init-fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.init-fields dt {
  font-size: 10px;
  color: var(--muted);
}

.init-fields dd {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.init-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
