<script setup lang="ts">
withDefaults(
  defineProps<{
    description?: string;
    image?: string;
  }>(),
  {
    description: '暂无数据',
    image: '',
  },
);
</script>

<template>
  <div class="empty">
    <img v-if="image" class="empty-image" :src="image" alt="" />
    <div v-else class="empty-image empty-image--placeholder" aria-hidden="true">
      <svg class="ic ic-lg" viewBox="0 0 24 24">
        <path d="M4 7h16M4 12h16M4 17h10" />
      </svg>
    </div>
    <p class="empty-description">{{ description }}</p>
    <div v-if="$slots.default" class="empty-content">
      <slot />
    </div>
    <div v-if="$slots.actions" class="empty-actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 32px 18px;
  text-align: center;
}

.empty-image {
  width: 64px;
  height: 64px;
  object-fit: contain;
}

.empty-image--placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--r-lg);
  background: var(--surface-2);
  color: var(--muted);
}

.empty-description {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
}

.empty-content {
  width: 100%;
}

.empty-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}
</style>
