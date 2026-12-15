<script setup lang="ts">
import { computed, reactive } from 'vue';
import type {
  ContentDemandInput,
  ContentDemandKind,
} from '../../api/content';

const props = withDefaults(
  defineProps<{
    initial?: Partial<ContentDemandInput>;
    submitting?: boolean;
  }>(),
  { initial: () => ({}), submitting: false },
);

const emit = defineEmits<{
  submit: [input: ContentDemandInput];
  cancel: [];
}>();

const form = reactive({
  title: props.initial.title ?? '',
  audience: props.initial.audience ?? '',
  expectedAt: props.initial.expectedAt ?? '',
  kind: (props.initial.kind ?? 'ARTICLE') as ContentDemandKind,
  refs: (props.initial.refs ?? []).join('\n'),
  format: props.initial.format ?? '',
});

const errors = computed(() => ({
  title: form.title.trim() ? '' : '该字段为必填项',
  audience: form.audience.trim() ? '' : '该字段为必填项',
  expectedAt: form.expectedAt ? '' : '该字段为必填项',
}));

const invalid = computed(
  () => Object.values(errors.value).some((message) => message !== ''),
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', {
    title: form.title.trim(),
    audience: form.audience.trim(),
    expectedAt: form.expectedAt,
    kind: form.kind,
    refs: form.refs
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0),
    format: form.format.trim(),
  });
}
</script>

<template>
  <div class="content-form">
    <el-form :model="form" label-position="top" @submit.prevent>
      <el-form-item label="标题" required :error="errors.title || undefined">
        <el-input v-model="form.title" placeholder="请输入标题" />
      </el-form-item>

      <el-form-item label="目标受众" required :error="errors.audience || undefined">
        <el-input v-model="form.audience" placeholder="请输入目标受众" />
      </el-form-item>

      <el-form-item label="期望时间" required :error="errors.expectedAt || undefined">
        <el-date-picker
          v-model="form.expectedAt"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="请选择日期"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="类型" required>
        <el-select v-model="form.kind" style="width: 100%">
          <el-option label="文档" value="ARTICLE" />
          <el-option label="视频" value="VIDEO" />
          <el-option label="课程" value="TUTORIAL" />
          <el-option label="案例" value="CASE_STUDY" />
          <el-option label="白皮书" value="WHITEPAPER" />
          <el-option label="其他" value="OTHER" />
        </el-select>
      </el-form-item>

      <el-form-item label="参考链接">
        <el-input
          v-model="form.refs"
          type="textarea"
          :rows="3"
          placeholder="每行一个链接"
        />
      </el-form-item>

      <el-form-item label="期望形式">
        <el-input v-model="form.format" placeholder="如：图文/视频" />
      </el-form-item>
    </el-form>

    <div class="content-form-actions">
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        提交
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.content-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.content-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}
</style>
