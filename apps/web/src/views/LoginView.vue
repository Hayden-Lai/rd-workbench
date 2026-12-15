<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  ElButton,
  ElCheckbox,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
} from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { ApiError } from '../api/client';
import { useUserStoreHook } from '../store/modules/user';
import { getTopMenu, initRouter } from '../router/utils';

defineOptions({
  name: 'LoginView',
});

const router = useRouter();

const ruleFormRef = ref<FormInstance>();
const submitting = ref(false);
const errorMessage = ref('');

const loginForm = reactive({
  username: '',
  password: '',
  remember: false,
});

const loginRules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

function toLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'AUTH_INVALID_CREDENTIALS':
        return '账号或密码错误';
      case 'AUTH_LOCKED': {
        const minutes =
          typeof error.details?.minutes === 'number'
            ? error.details.minutes
            : undefined;
        return minutes === undefined
          ? '账号已锁定，请稍后再试'
          : `账号已锁定，请 ${minutes} 分钟后再试`;
      }
      case 'AUTH_MUST_CHANGE_PASSWORD':
        return '首次登录需修改密码';
      default:
        return error.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return '登录失败，请稍后重试';
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';

  if (!ruleFormRef.value) {
    return;
  }

  const valid = await ruleFormRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }

  const username = loginForm.username.trim();
  if (username === '' || loginForm.password === '') {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  submitting.value = true;
  try {
    useUserStoreHook().SET_ISREMEMBERED(loginForm.remember);
    const result = await useUserStoreHook().loginByUsername({
      username,
      password: loginForm.password,
      remember: loginForm.remember,
    });

    if (!result.success) {
      throw new Error('登录失败，请稍后重试');
    }

    await initRouter();
    const topMenu = getTopMenu(true);
    await router.push(topMenu?.path ?? '/dashboard');
    ElMessage.success('登录成功');
  } catch (error) {
    errorMessage.value = toLoginError(error);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login-view">
    <section class="login-view__brand" aria-label="品牌区">
      <div class="login-view__brand-mark" aria-hidden="true"></div>
      <h1>研发工作台</h1>
      <p>月度工作与积分管理</p>
    </section>

    <section class="login-view__panel" aria-label="登录">
      <div class="login-view__form-wrap">
        <h2>登录</h2>

        <el-form
          ref="ruleFormRef"
          :model="loginForm"
          :rules="loginRules"
          size="large"
          class="login-view__form"
        >
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              data-testid="username"
              name="username"
              autocomplete="username"
              clearable
              placeholder="账号"
            />
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              data-testid="password"
              name="password"
              type="password"
              show-password
              autocomplete="current-password"
              clearable
              placeholder="密码"
            />
          </el-form-item>

          <el-checkbox
            v-model="loginForm.remember"
            data-testid="remember"
            class="login-view__remember"
          >
            保持登录
          </el-checkbox>

          <p v-if="errorMessage" class="login-view__error" role="alert">
            {{ errorMessage }}
          </p>

          <el-button
            class="login-view__submit"
            data-testid="submit"
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            @click="handleSubmit"
          >
            {{ submitting ? '登录中…' : '登录' }}
          </el-button>
        </el-form>
      </div>

      <div
        class="login-view__wecom"
        aria-disabled="true"
        style="pointer-events: none"
      >
        <div class="login-view__wecom-icon" aria-hidden="true"></div>
        <p>企业微信扫码登录（未启用）</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-view {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(340px, 0.9fr) minmax(420px, 1.1fr);
  background: var(--bg);
  color: var(--fg);
}

.login-view__brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: 64px;
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.login-view__brand-mark {
  width: 42px;
  height: 42px;
  border-radius: var(--r-lg);
  background: var(--accent);
}

.login-view__brand h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.login-view__brand p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.login-view__panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 48px;
}

.login-view__form-wrap {
  width: min(420px, 100%);
}

.login-view__form-wrap h2 {
  margin: 0 0 20px;
  font-size: 20px;
  font-weight: 600;
}

.login-view__form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-view__form :deep(.el-form-item) {
  margin-bottom: 0;
}

.login-view__form :deep(.el-input__wrapper) {
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  box-shadow: none;
}

.login-view__form :deep(.el-input__wrapper.is-focus) {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent) inset;
}

.login-view__form :deep(.el-input__inner) {
  height: 36px;
  color: var(--fg);
  font-size: 13px;
}

.login-view__remember {
  align-self: flex-start;
  margin: 4px 0 0;
  color: var(--fg-2);
  font-size: 12px;
}

.login-view__error {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}

.login-view__submit {
  width: 100%;
  min-height: 38px;
  margin-top: 4px;
}

.login-view__wecom {
  width: min(420px, 100%);
  padding: 14px;
  border: 1px dashed var(--border);
  border-radius: var(--r-lg);
  background: var(--surface-2);
  color: var(--muted);
  text-align: center;
  user-select: none;
}

.login-view__wecom-icon {
  width: 28px;
  height: 28px;
  margin: 0 auto 8px;
  border-radius: var(--r-md);
  background: var(--surface);
  border: 1px solid var(--border);
}

.login-view__wecom p {
  margin: 0;
  font-size: 12px;
}
</style>
