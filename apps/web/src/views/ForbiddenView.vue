<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

async function goToDashboard(): Promise<void> {
  await router.replace('/dashboard');
}
</script>

<template>
  <main class="forbidden-view">
    <h1>无权限访问</h1>
    <p>你没有访问该页面的权限，如有疑问请联系管理员。</p>
    <button type="button" class="forbidden-view__button" @click="goToDashboard">
      返回工作台
    </button>
  </main>
</template>

<style scoped>
.forbidden-view {
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  text-align: center;
  background: var(--bg);
  color: var(--fg);
}

h1 {
  font-size: 20px;
  font-weight: 600;
}

p {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
  max-width: 420px;
}

.forbidden-view__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  margin-top: 6px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: var(--r-md);
  background: var(--accent);
  color: var(--accent-on);
  font-size: 12.5px;
  font-weight: 550;
  cursor: pointer;
  transition:
    background var(--motion) var(--ease),
    border-color var(--motion) var(--ease);
}

.forbidden-view__button:hover {
  background: var(--accent-hover);
  border-color: var(--accent-hover);
}
</style>
