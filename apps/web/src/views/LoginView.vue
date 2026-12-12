<script setup lang="ts">
import { ref } from 'vue';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';

const sessionStore = useSessionStore();

const username = ref('');
const password = ref('');
const remember = ref(false);
const submitting = ref(false);
const errorMessage = ref('');

function toLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'AUTH_INVALID_CREDENTIALS':
        return '账号或密码错误';
      case 'AUTH_LOCKED': {
        const minutes =
          typeof error.details?.minutes === 'number' ? error.details.minutes : undefined;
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

  if (username.value.trim() === '' || password.value === '') {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  submitting.value = true;
  try {
    await sessionStore.login({
      username: username.value.trim(),
      password: password.value,
      remember: remember.value,
    });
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
        <form class="login-view__form" @submit.prevent="handleSubmit">
          <div class="login-view__field">
            <label for="login-username">用户名</label>
            <input
              id="login-username"
              v-model="username"
              data-testid="username"
              name="username"
              type="text"
              autocomplete="username"
            />
          </div>

          <div class="login-view__field">
            <label for="login-password">密码</label>
            <input
              id="login-password"
              v-model="password"
              data-testid="password"
              name="password"
              type="password"
              autocomplete="current-password"
            />
          </div>

          <label class="login-view__remember">
            <input v-model="remember" data-testid="remember" type="checkbox" />
            <span>保持登录</span>
          </label>

          <p v-if="errorMessage" class="login-view__error" role="alert">
            {{ errorMessage }}
          </p>

          <button type="submit" class="login-view__submit" :disabled="submitting">
            {{ submitting ? '登录中…' : '登录' }}
          </button>
        </form>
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
  width: min(400px, 100%);
}

.login-view__form-wrap h2 {
  margin: 0 0 20px;
  font-size: 20px;
  font-weight: 600;
}

.login-view__form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.login-view__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.login-view__field label {
  color: var(--muted);
  font-size: 12px;
}

.login-view__field input {
  width: 100%;
  height: 38px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 13px;
}

.login-view__field input:focus {
  outline: none;
  border-color: var(--accent);
}

.login-view__remember {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--fg-2);
  font-size: 12px;
  cursor: pointer;
}

.login-view__remember input {
  width: 14px;
  height: 14px;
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
  height: 38px;
  border: none;
  border-radius: var(--r-md);
  background: var(--accent);
  color: var(--accent-on);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background var(--motion) var(--ease),
    opacity var(--motion) var(--ease);
}

.login-view__submit:hover {
  background: var(--accent-hover);
}

.login-view__submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.login-view__wecom {
  width: min(400px, 100%);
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
