<script setup lang="ts">
import { onMounted, ref } from 'vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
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

    <BaseLoading v-if="loading" size="lg" text="工作建议加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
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
</style>
