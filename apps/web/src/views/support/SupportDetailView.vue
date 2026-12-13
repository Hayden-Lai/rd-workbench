<script setup lang="ts">
import { useRoute } from 'vue-router';
import BaseEmpty from '../../components/base/BaseEmpty.vue';

const route = useRoute();
</script>

<template>
  <section class="support-detail-placeholder">
    <h1>支持单详情</h1>
    <p class="support-detail-hint">支持单 #{{ route.params.id }}</p>
    <BaseEmpty description="支持单详情页建设中" />
  </section>
</template>

<style scoped>
.support-detail-placeholder {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.support-detail-placeholder h1 {
  font-size: 20px;
  font-weight: 600;
}

.support-detail-hint {
  font-size: 11.5px;
  color: var(--muted);
}
</style>
