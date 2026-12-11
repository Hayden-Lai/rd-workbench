<script setup lang="ts">
type LoadingSize = 'sm' | 'md' | 'lg';

withDefaults(
  defineProps<{
    size?: LoadingSize;
    text?: string;
    fullscreen?: boolean;
  }>(),
  {
    size: 'md',
    text: '加载中...',
    fullscreen: false,
  },
);
</script>

<template>
  <div class="loading" :class="[`loading-${size}`, { 'loading-fullscreen': fullscreen }]">
    <span class="loading-spinner" aria-hidden="true"></span>
    <span v-if="text" class="loading-text">{{ text }}</span>
  </div>
</template>

<style scoped>
.loading {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--muted);
}

.loading-sm .loading-spinner {
  width: 14px;
  height: 14px;
  border-width: 2px;
}

.loading-sm .loading-text {
  font-size: 11px;
}

.loading-md .loading-spinner {
  width: 20px;
  height: 20px;
  border-width: 2px;
}

.loading-md .loading-text {
  font-size: 12.5px;
}

.loading-lg .loading-spinner {
  width: 28px;
  height: 28px;
  border-width: 3px;
}

.loading-lg .loading-text {
  font-size: 13.5px;
}

.loading-spinner {
  display: inline-block;
  border-style: solid;
  border-color: var(--accent);
  border-right-color: transparent;
  border-radius: 50%;
  animation: loading-spin 700ms linear infinite;
}

.loading-text {
  line-height: 1.5;
}

.loading-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  background: var(--bg);
}

@keyframes loading-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
