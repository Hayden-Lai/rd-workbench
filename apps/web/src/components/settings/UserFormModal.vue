<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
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
  <el-dialog
    v-if="visible"
    :model-value="visible"
    :title="isEdit ? '编辑用户' : '新建用户'"
    width="520px"
    :close-on-click-modal="false"
    @update:model-value="!$event && emit('cancel')"
  >
    <el-form class="user-form" label-width="90px">
      <el-form-item label="用户名" :error="errors.username" required>
        <el-input v-model="form.username" :disabled="isEdit" />
      </el-form-item>

      <el-form-item label="姓名" :error="errors.displayName" required>
        <el-input v-model="form.display_name" />
      </el-form-item>

      <el-form-item label="邮箱" :error="errors.email">
        <el-input v-model="form.email" type="email" />
      </el-form-item>

      <el-form-item label="电话">
        <el-input v-model="form.phone" />
      </el-form-item>

      <el-form-item
        v-if="!isEdit"
        label="初始密码"
        :error="errors.password"
        required
      >
        <el-input v-model="form.password" type="password" show-password />
      </el-form-item>

      <div class="user-form-grid">
        <el-form-item label="主角色 ID" :error="errors.role" required>
          <el-input v-model="form.primary_role_id" type="number" />
        </el-form-item>
        <el-form-item label="KPI 角色 ID">
          <el-input v-model="form.kpi_role_id" type="number" />
        </el-form-item>
        <el-form-item label="组织 ID">
          <el-input v-model="form.org_unit_id" type="number" />
        </el-form-item>
      </div>

      <el-form-item label="企微账号">
        <el-input v-model="form.wecom_userid" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        保存
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.user-form {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
</style>
