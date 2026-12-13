<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import FormInput from '../form/FormInput.vue';
import type { User } from '../../api/users';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    user?: User | null;
    submitting?: boolean;
  }>(),
  { visible: false, user: null, submitting: false },
);

const emit = defineEmits<{
  submit: [
    payload: {
      username: string;
      display_name: string;
      email?: string;
      phone?: string;
      password?: string;
      primary_role_id: number;
      kpi_role_id?: number;
      org_unit_id?: number;
      wecom_userid?: string;
    },
  ];
  cancel: [];
}>();

const form = reactive({
  username: '',
  display_name: '',
  email: '',
  phone: '',
  password: '',
  primary_role_id: '',
  kpi_role_id: '',
  org_unit_id: '',
  wecom_userid: '',
});

const isEdit = computed(() => props.user !== null);

function syncFromUser(): void {
  form.username = props.user?.username ?? '';
  form.display_name = props.user?.displayName ?? '';
  form.email = props.user?.email ?? '';
  form.phone = props.user?.phone ?? '';
  form.password = '';
  form.primary_role_id = props.user?.primaryRoleId
    ? String(props.user.primaryRoleId)
    : '';
  form.kpi_role_id = props.user?.kpiRoleId ? String(props.user.kpiRoleId) : '';
  form.org_unit_id = props.user?.orgUnitId ? String(props.user.orgUnitId) : '';
  form.wecom_userid = props.user?.wecomUserid ?? '';
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) syncFromUser();
  },
  { immediate: true },
);

const errors = computed(() => {
  const emailInvalid =
    form.email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const passwordInvalid =
    !isEdit.value &&
    (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password));
  const roleInvalid = !/^\d+$/.test(form.primary_role_id);
  return {
    username: form.username.trim() ? '' : '该字段为必填项',
    displayName: form.display_name.trim() ? '' : '该字段为必填项',
    email: emailInvalid ? '邮箱格式不正确' : '',
    password: passwordInvalid ? '密码至少 8 位且包含字母和数字' : '',
    role: roleInvalid ? '请选择主角色' : '',
  };
});

const invalid = computed(
  () => Object.values(errors.value).some((message) => message !== ''),
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', {
    username: form.username.trim(),
    display_name: form.display_name.trim(),
    ...(form.email.trim() ? { email: form.email.trim() } : {}),
    ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
    ...(!isEdit.value ? { password: form.password } : {}),
    primary_role_id: Number(form.primary_role_id),
    ...(form.kpi_role_id ? { kpi_role_id: Number(form.kpi_role_id) } : {}),
    ...(form.org_unit_id ? { org_unit_id: Number(form.org_unit_id) } : {}),
    ...(form.wecom_userid.trim()
      ? { wecom_userid: form.wecom_userid.trim() }
      : {}),
  });
}
</script>

<template>
  <BaseModal
    :visible="visible"
    :title="isEdit ? '编辑用户' : '新建用户'"
    :footer="false"
    @update:visible="!$event && emit('cancel')"
  >
    <form class="user-form" @submit.prevent="submit">
      <FormInput v-model="form.username" label="用户名" :disabled="isEdit" required />
      <p v-if="errors.username" class="field-error">{{ errors.username }}</p>

      <FormInput v-model="form.display_name" label="姓名" required />
      <p v-if="errors.displayName" class="field-error">{{ errors.displayName }}</p>

      <FormInput v-model="form.email" label="邮箱" type="email" />
      <p v-if="errors.email" class="field-error">{{ errors.email }}</p>

      <FormInput v-model="form.phone" label="电话" />

      <FormInput
        v-if="!isEdit"
        v-model="form.password"
        label="初始密码"
        type="password"
        required
      />
      <p v-if="errors.password" class="field-error">{{ errors.password }}</p>

      <div class="user-form-grid">
        <label class="native-label">
          <span>主角色 ID <em>*</em></span>
          <input v-model="form.primary_role_id" type="number" />
        </label>
        <label class="native-label">
          <span>KPI 角色 ID</span>
          <input v-model="form.kpi_role_id" type="number" />
        </label>
        <label class="native-label">
          <span>组织 ID</span>
          <input v-model="form.org_unit_id" type="number" />
        </label>
      </div>
      <p v-if="errors.role" class="field-error">{{ errors.role }}</p>

      <FormInput v-model="form.wecom_userid" label="企微账号" />

      <div class="user-form-actions">
        <BaseButton type="button" variant="secondary" size="sm" @click="emit('cancel')">
          取消
        </BaseButton>
        <BaseButton
          type="submit"
          variant="primary"
          size="sm"
          :disabled="invalid || submitting"
          :loading="submitting"
        >
          保存
        </BaseButton>
      </div>
    </form>
  </BaseModal>
</template>

<style scoped>
.user-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.user-form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.native-label em {
  color: var(--state-danger);
  font-style: normal;
}

.native-label input {
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.field-error {
  font-size: 10px;
  color: var(--state-danger);
}

.user-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}
</style>
