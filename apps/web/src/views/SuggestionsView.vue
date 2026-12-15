<script setup lang="ts">
import { onMounted, ref } from 'vue';
import SuggestionList from '../components/suggestions/SuggestionList.vue';
import { ApiError } from '../api/client';
import { listSuggestions, type Suggestion } from '../api/suggestions';

const suggestions = ref<Suggestion[]>([]);
const loading = ref(true);
const error = ref('');

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作建议失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    suggestions.value = await listSuggestions();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="suggestions-view">
    <header class="suggestions-head">
      <h1>工作建议</h1>
      <p class="suggestions-subtitle">规则与 AI 生成的下一步行动建议</p>
    </header>

    <el-skeleton v-if="loading" :rows="3" animated />
    <div v-else-if="error" class="suggestions-state">
      <el-alert type="error" :closable="false" :title="error" />
      <el-button size="small" @click="load">重试</el-button>
    </div>
    <SuggestionList v-else :suggestions="suggestions" @acted="load" />
  </section>
</template>

<style scoped>
.suggestions-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.suggestions-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.suggestions-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.suggestions-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
</style>
