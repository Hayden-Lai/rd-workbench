<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string;
    description?: string;
  }>(),
  {
    description: '',
  },
);
</script>

<template>
  <header class="page-header">
    <div class="page-header__heading">
      <h1 class="page-header__title">{{ title }}</h1>
      <p v-if="description || $slots.description" class="page-header__description">
        <slot name="description">{{ description }}</slot>
      </p>
    </div>
    <div v-if="$slots.actions" class="page-header__actions">
      <slot name="actions" />
    </div>
  </header>
</template>

<style scoped>
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.page-header__heading {
  min-width: 0;
}

.page-header__title {
  font-size: 20px;
  line-height: 1.3;
  font-weight: 650;
  letter-spacing: -0.015em;
}

.page-header__description {
  margin-top: 4px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
}

.page-header__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
}
</style>
