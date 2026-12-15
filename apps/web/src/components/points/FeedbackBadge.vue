<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  feedback: 'normal' | 'attention';
}>();

const label = computed(() => (props.feedback === 'attention' ? '关注' : '正常'));
const tagType = computed(() =>
  props.feedback === 'attention' ? 'warning' : 'success',
);
</script>

<template>
  <el-tag :type="tagType" effect="light" round>
    {{ label }}
  </el-tag>
</template>
