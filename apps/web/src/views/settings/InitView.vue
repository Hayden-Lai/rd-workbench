<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  getInitStatus,
  resetBaseline,
  runInit,
  type InitStatus,
} from '../../api/init';
import { confirmDanger } from '../../utils/confirm';

interface BaselineRow {
  label: string;
  value: string;
}

const sessionStore = useSessionStore();
const status = ref<InitStatus | null>(null);
const loading = ref(true);
const submitting = ref(false);
const error = ref('');

const isBoss = computed(() => sessionStore.roles.includes('boss'));

const baselineRows = computed<BaselineRow[]>(() => [
  { label: '基线版本', value: status.value?.baselineVersion ?? '—' },
  { label: '初始化时间', value: status.value?.initializedAt ?? '—' },
  { label: '初始化人', value: status.value?.initializedBy ?? '—' },
]);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载初始化状态失败，请稍后重试';
}

function isAlreadyInitialized(cause: unknown): boolean {
  return (
    cause instanceof ApiError &&
    (cause.status === 409 || cause.code === 'CONFLICT_DUPLICATE')
  );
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
  try {
    await runInit();
    ElMessage.success('初始化已完成');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      ElMessage.info('初始化已执行，无需重复操作');
      await load();
    } else {
      ElMessage.error(messageOf(cause));
    }
  } finally {
    submitting.value = false;
  }
}

async function reset(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  const confirmed = await confirmDanger('恢复默认将生成新版本基线，确定继续？', {
    title: '恢复默认',
  });
  if (!confirmed) return;

  submitting.value = true;
  try {
    await resetBaseline();
    ElMessage.success('已恢复默认');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      ElMessage.info('初始化已执行，无需重复操作');
      await load();
    } else {
      ElMessage.error(messageOf(cause));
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

    <el-skeleton v-if="loading" :rows="4" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :closable="false"
      :title="error"
    >
      <el-button size="small" @click="load">重试</el-button>
    </el-alert>

    <el-empty
      v-else-if="!isBoss"
      description="仅 BOSS 可执行初始化"
    />

    <el-empty
      v-else-if="isBoss && status === null"
      description="无初始化状态，请稍后重试或刷新"
    />

    <template v-else-if="isBoss && status">
      <section v-if="!status.initialized" class="init-card">
        <h2>初始化向导</h2>
        <p class="init-desc">
          首次上线必须由 BOSS 执行初始化，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历；DoD 模板；通知模板；建议规则；可选示例月度计划/结算。
        </p>
        <el-steps
          :active="0"
          finish-status="success"
          align-center
          class="init-steps"
        >
          <el-step title="确认权限" />
          <el-step title="预置数据" />
          <el-step title="生成基线" />
        </el-steps>
        <div class="init-actions">
          <el-button
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            @click="initialize"
          >
            开始初始化
          </el-button>
        </div>
      </section>

      <section v-else class="init-card">
        <h2>基线信息</h2>
        <el-table
          :data="baselineRows"
          size="small"
          class="init-table"
        >
          <el-table-column prop="label" label="字段" width="120" />
          <el-table-column prop="value" label="值" />
        </el-table>
        <p class="init-desc">
          恢复默认将生成新版本基线，不影响已有业务数据。
        </p>
        <div class="init-actions">
          <el-button
            type="danger"
            :loading="submitting"
            :disabled="submitting"
            @click="reset"
          >
            恢复默认（生成新版本）
          </el-button>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.init-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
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
  gap: 12px;
  padding: 16px;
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

.init-steps {
  margin-top: 4px;
}

.init-table {
  width: 100%;
}

.init-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
