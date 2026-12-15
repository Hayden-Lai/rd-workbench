<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../api/client';
import {
  changePassword,
  getProfile,
  updateNotificationPrefs,
  updateProfile,
  type NotificationPrefs,
  type ProfileInfo,
} from '../api/profile';

const profile = ref<ProfileInfo | null>(null);
const loading = ref(true);
const error = ref('');

const editing = ref(false);
const saving = ref(false);
const form = reactive({ displayName: '', email: '', phone: '' });

const oldPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const changingPassword = ref(false);

const prefs = reactive<NotificationPrefs>({
  quietHoursEnabled: false,
  quietStart: null,
  quietEnd: null,
  channels: { inApp: true, wecom: false },
});
const prefsSaving = ref(false);

const profileData = computed(() => profile.value);

const strength = computed(() => {
  const value = newPassword.value;
  if (value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value)) {
    return '强';
  }
  if (value.length >= 8) {
    return '弱';
  }
  return '中';
});

const passwordMismatch = computed(
  () => confirmPassword.value.length > 0 && confirmPassword.value !== newPassword.value,
);

const canChangePassword = computed(
  () =>
    oldPassword.value.length > 0 &&
    newPassword.value.length >= 8 &&
    confirmPassword.value === newPassword.value &&
    !changingPassword.value,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

function updateQuietStart(value: unknown): void {
  prefs.quietStart = typeof value === 'string' && value ? value : null;
}

function updateQuietEnd(value: unknown): void {
  prefs.quietEnd = typeof value === 'string' && value ? value : null;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const data = await getProfile();
    profile.value = data;
    form.displayName = data.displayName;
    form.email = data.email ?? '';
    form.phone = data.phone ?? '';
    Object.assign(prefs, data.notificationPrefs);
  } catch (cause) {
    const message = messageOf(cause);
    error.value = message;
    ElMessage.error(message);
  } finally {
    loading.value = false;
  }
}

function startEdit(): void {
  if (!profile.value) return;
  form.displayName = profile.value.displayName;
  form.email = profile.value.email ?? '';
  form.phone = profile.value.phone ?? '';
  editing.value = true;
}

async function saveProfile(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    const updated = await updateProfile({
      displayName: form.displayName,
      email: form.email || undefined,
      phone: form.phone || undefined,
    });
    profile.value = updated;
    editing.value = false;
    error.value = '';
    ElMessage.success('保存成功');
  } catch (cause) {
    const message = messageOf(cause);
    error.value = message;
    ElMessage.error(message);
  } finally {
    saving.value = false;
  }
}

async function submitPassword(): Promise<void> {
  if (!canChangePassword.value) return;
  changingPassword.value = true;
  try {
    await changePassword({
      oldPassword: oldPassword.value,
      newPassword: newPassword.value,
    });
    oldPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    error.value = '';
    ElMessage.success('密码已修改，请重新登录');
  } catch (cause) {
    const message = messageOf(cause);
    error.value = message;
    ElMessage.error(message);
  } finally {
    changingPassword.value = false;
  }
}

async function savePrefs(): Promise<void> {
  if (prefsSaving.value) return;
  prefsSaving.value = true;
  try {
    const saved = await updateNotificationPrefs({
      quietHoursEnabled: prefs.quietHoursEnabled,
      quietStart: prefs.quietStart,
      quietEnd: prefs.quietEnd,
      channels: { inApp: true, wecom: prefs.channels.wecom },
    });
    Object.assign(prefs, saved);
    error.value = '';
    ElMessage.success('偏好已保存');
  } catch (cause) {
    const message = messageOf(cause);
    error.value = message;
    ElMessage.error(message);
  } finally {
    prefsSaving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="profile-view">
    <header class="profile-head">
      <h1>个人中心</h1>
      <p class="profile-subtitle">资料、密码与通知偏好</p>
    </header>

    <el-skeleton v-if="loading" class="profile-skeleton" :rows="4" animated />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="!profileData" description="暂无个人资料" />

    <template v-else>
      <div v-if="profileData" class="profile-content">
        <el-card class="profile-card" shadow="never">
          <template #header>
            <div class="card-header">
              <span>个人资料</span>
              <el-button @click="startEdit">编辑资料</el-button>
            </div>
          </template>

          <el-descriptions :column="2" border>
            <el-descriptions-item label="用户名">
              {{ profileData.username }}
            </el-descriptions-item>
            <el-descriptions-item label="姓名">
              {{ profileData.displayName }}
            </el-descriptions-item>
            <el-descriptions-item label="邮箱">
              {{ profileData.email ?? '—' }}
            </el-descriptions-item>
            <el-descriptions-item label="电话">
              {{ profileData.phone ?? '—' }}
            </el-descriptions-item>
            <el-descriptions-item label="主角色 ID">
              {{ profileData.primaryRoleId ?? '—' }}
            </el-descriptions-item>
            <el-descriptions-item label="KPI 角色 ID">
              {{ profileData.kpiRoleId ?? '—' }}
            </el-descriptions-item>
            <el-descriptions-item label="组织 ID">
              {{ profileData.orgUnitId ?? '—' }}
            </el-descriptions-item>
            <el-descriptions-item label="企微账号">
              {{ profileData.wecomUserid ?? '—' }}
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <el-card class="profile-card" shadow="never">
          <template #header>
            <span>修改密码</span>
          </template>

          <el-form label-width="80px">
            <el-form-item label="旧密码">
              <el-input v-model="oldPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="新密码">
              <el-input v-model="newPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="确认新密码">
              <el-input v-model="confirmPassword" type="password" show-password />
            </el-form-item>
          </el-form>

          <p class="password-strength">密码强度：{{ strength }}</p>

          <el-alert
            v-if="passwordMismatch"
            class="password-alert"
            title="两次输入的新密码不一致"
            type="error"
            :closable="false"
            show-icon
          />

          <div class="profile-actions">
            <el-button
              type="primary"
              :disabled="!canChangePassword"
              :loading="changingPassword"
              @click="submitPassword"
            >
              修改密码
            </el-button>
          </div>
        </el-card>

        <el-card class="profile-card" shadow="never">
          <template #header>
            <span>通知偏好</span>
          </template>

          <el-form label-width="80px">
            <el-form-item label="开启免打扰">
              <el-switch v-model="prefs.quietHoursEnabled" />
            </el-form-item>
            <el-form-item label="开始">
              <el-time-picker
                :model-value="prefs.quietStart ?? ''"
                format="HH:mm"
                value-format="HH:mm"
                :disabled="!prefs.quietHoursEnabled"
                placeholder="选择时间"
                @update:model-value="updateQuietStart"
              />
            </el-form-item>
            <el-form-item label="结束">
              <el-time-picker
                :model-value="prefs.quietEnd ?? ''"
                format="HH:mm"
                value-format="HH:mm"
                :disabled="!prefs.quietHoursEnabled"
                placeholder="选择时间"
                @update:model-value="updateQuietEnd"
              />
            </el-form-item>
            <el-form-item label="通知渠道">
              <el-checkbox :model-value="true" disabled>站内通知</el-checkbox>
              <el-checkbox :model-value="prefs.channels.wecom" disabled>
                企微渠道（未启用）
              </el-checkbox>
            </el-form-item>
          </el-form>

          <div class="profile-actions">
            <el-button type="primary" :loading="prefsSaving" @click="savePrefs">
              保存偏好
            </el-button>
          </div>
        </el-card>
      </div>
    </template>

    <el-dialog v-model="editing" title="编辑资料" width="480px">
      <el-form label-width="80px">
        <el-form-item label="姓名">
          <el-input v-model="form.displayName" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" type="email" />
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="form.phone" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="editing = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveProfile">
          保存
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.profile-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.profile-head h1 {
  margin: 0;
  font-size: var(--text-xl);
  color: var(--fg);
}

.profile-subtitle {
  margin: var(--space-1) 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.profile-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.password-strength {
  margin-top: var(--space-3);
  font-size: var(--text-xs);
  color: var(--muted);
}

.password-alert {
  margin-top: var(--space-3);
}

.profile-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--space-4);
}
</style>
