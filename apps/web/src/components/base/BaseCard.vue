<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string;
    subtitle?: string;
    padding?: boolean;
    hoverable?: boolean;
    loading?: boolean;
    error?: string;
    empty?: boolean;
  }>(),
  {
    title: '',
    subtitle: '',
    padding: true,
    hoverable: false,
    loading: false,
    error: '',
    empty: false,
  },
);
</script>

<template>
  <section
    class="card"
    :class="{
      'card-hoverable': hoverable,
      'card-loading': loading,
      'card-error': Boolean(error),
      'card-empty': empty,
    }"
  >
    <header v-if="title || subtitle || $slots.header" class="card-header">
      <slot name="header">
        <div>
          <h3 v-if="title" class="card-title">{{ title }}</h3>
          <p v-if="subtitle" class="card-subtitle">{{ subtitle }}</p>
        </div>
      </slot>
    </header>

    <div class="card-body" :class="{ 'card-body--no-padding': !padding }">
      <div v-if="loading" class="card-loading-placeholder" aria-label="加载中">
        <span class="card-skeleton"></span>
        <span class="card-skeleton"></span>
        <span class="card-skeleton card-skeleton--short"></span>
      </div>
      <div v-else-if="error" class="card-error-text" role="alert">{{ error }}</div>
      <div v-else-if="empty" class="card-empty-text">暂无数据</div>
      <slot v-else />
    </div>

    <footer v-if="$slots.footer" class="card-footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<style scoped>
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  min-width: 0;
  box-shadow: var(--shadow-card);
  transition:
    box-shadow var(--motion) var(--ease),
    border-color var(--motion) var(--ease);
}

.card-hoverable:hover {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-pop);
}

.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 0;
}

.card-title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.005em;
}

.card-subtitle {
  font-size: 11px;
  color: var(--muted);
  margin-top: 2px;
  line-height: 1.5;
}

.card-body {
  padding: 14px 18px 18px;
}

.card-body--no-padding {
  padding: 0;
}

.card-footer {
  padding: 11px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 11px;
  color: var(--muted);
}

.card-loading-placeholder {
  display: grid;
  gap: 10px;
}

.card-skeleton {
  display: block;
  height: 14px;
  border-radius: 4px;
  background: var(--surface-3);
  animation: card-pulse 1.4s ease-in-out infinite;
}

.card-skeleton--short {
  width: 60%;
}

.card-error-text {
  color: var(--state-danger);
  font-size: 12.5px;
  line-height: 1.6;
}

.card-empty-text {
  color: var(--muted);
  font-size: 12.5px;
  text-align: center;
  padding: 12px 0;
}

@keyframes card-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}
</style>
