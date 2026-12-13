<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../base/BaseButton.vue';
import BaseTag from '../base/BaseTag.vue';
import { actOnSuggestion, type Suggestion, type SuggestionAction } from '../../api/suggestions';

const props = defineProps<{
  suggestion: Suggestion;
}>();

const emit = defineEmits<{
  acted: [];
}>();

const router = useRouter();
const acting = ref(false);

const sourceLabel = computed(() =>
  props.suggestion.source === 'ai' ? 'AI' : '规则',
);
const priorityColor = computed(() => {
  switch (props.suggestion.priority) {
    case 'P0':
      return 'danger';
    case 'P1':
      return 'warning';
    case 'P2':
      return 'primary';
    default:
      return 'default';
  }
});
const confidenceText = computed(
  () => `${Math.round(props.suggestion.confidence * 100)}%`,
);
const canIgnore = computed(
  () =>
    props.suggestion.priority === 'P2' || props.suggestion.priority === 'P3',
);

async function act(action: SuggestionAction): Promise<void> {
  if (acting.value) return;
  acting.value = true;
  try {
    await actOnSuggestion(props.suggestion.id, action);
    if (action === 'goto' && props.suggestion.link) {
      await router.push(props.suggestion.link);
    }
    emit('acted');
  } finally {
    acting.value = false;
  }
}
</script>

<template>
  <article class="suggestion-card">
    <div class="suggestion-head">
      <BaseTag color="info" size="sm">{{ sourceLabel }}</BaseTag>
      <span class="suggestion-rule">{{ suggestion.ruleCode }}</span>
      <BaseTag :color="priorityColor" size="sm">{{ suggestion.priority }}</BaseTag>
      <span class="suggestion-confidence">置信度 {{ confidenceText }}</span>
    </div>
    <h3 class="suggestion-title">{{ suggestion.title }}</h3>
    <p class="suggestion-detail">{{ suggestion.detail }}</p>
    <p class="suggestion-points">预计补分 {{ suggestion.expectedPoints }}</p>
    <div class="suggestion-actions">
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="acting"
        @click="act('goto')"
      >
        去处理
      </BaseButton>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="acting"
        @click="act('later')"
      >
        稍后
      </BaseButton>
      <BaseButton
        type="button"
        variant="secondary"
        size="sm"
        :disabled="acting"
        @click="act('snooze_week')"
      >
        本周不再提示
      </BaseButton>
      <BaseButton
        v-if="canIgnore"
        type="button"
        variant="secondary"
        size="sm"
        :disabled="acting"
        @click="act('ignore')"
      >
        忽略
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.suggestion-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 13px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.suggestion-head {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}

.suggestion-rule,
.suggestion-confidence {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.suggestion-title {
  font-size: 13px;
  font-weight: 600;
}

.suggestion-detail {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.suggestion-points {
  font-size: 10.5px;
  color: var(--muted);
}

.suggestion-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 3px;
}
</style>
