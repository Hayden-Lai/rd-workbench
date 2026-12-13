<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../components/base/BaseButton.vue';
import BaseCard from '../components/base/BaseCard.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import FormInput from '../components/form/FormInput.vue';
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
const profileNotice = ref('');
const form = reactive({ displayName: '', email: '', phone: '' });

const oldPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const changingPassword = ref(false);
const passwordNotice = ref('');

const prefs = reactive<NotificationPrefs>({
  quietHoursEnabled: false,
  quietStart: null,
  quietEnd: null,
  channels: { inApp: true, wecom: false },
});
const prefsSaving = ref(false);
const prefsNotice = ref('');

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
    error.value = messageOf(cause);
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
  profileNotice.value = '';
}

async function saveProfile(): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  profileNotice.value = '';
  try {
    const updated = await updateProfile({
      displayName: form.displayName,
      email: form.email || undefined,
      phone: form.phone || undefined,
    });
    profile.value = updated;
    editing.value = false;
    profileNotice.value = '保存成功';
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function submitPassword(): Promise<void> {
  if (!canChangePassword.value) return;
  changingPassword.value = true;
  passwordNotice.value = '';
  try {
    await changePassword({
      oldPassword: oldPassword.value,
      newPassword: newPassword.value,
    });
    oldPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    passwordNotice.value = '密码已修改，请重新登录';
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    changingPassword.value = false;
  }
}

async function savePrefs(): Promise<void> {
  if (prefsSaving.value) return;
  prefsSaving.value = true;
  prefsNotice.value = '';
  try {
    const saved = await updateNotificationPrefs({
      quietHoursEnabled: prefs.quietHoursEnabled,
      quietStart: prefs.quietStart,
      quietEnd: prefs.quietEnd,
      channels: { inApp: true, wecom: prefs.channels.wecom },
    });
    Object.assign(prefs, saved);
    prefsNotice.value = '偏好已保存';
  } catch (cause) {
    error.value = messageOf(cause);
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

    <BaseLoading v-if="loading" size="lg" text="个人资料加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="!profile" description="暂无个人资料" />

    <template v-else>
      <BaseCard title="个人资料">
        <dl class="profile-grid">
          <div><dt>用户名</dt><dd>{{ profile.username }}</dd></div>
          <div><dt>姓名</dt><dd>{{ profile.displayName }}</dd></div>
          <div><dt>邮箱</dt><dd>{{ profile.email ?? '—' }}</dd></div>
          <div><dt>电话</dt><dd>{{ profile.phone ?? '—' }}</dd></div>
          <div><dt>主角色 ID</dt><dd>{{ profile.primaryRoleId ?? '—' }}</dd></div>
          <div><dt>KPI 角色 ID</dt><dd>{{ profile.kpiRoleId ?? '—' }}</dd></div>
          <div><dt>组织 ID</dt><dd>{{ profile.orgUnitId ?? '—' }}</dd></div>
          <div><dt>企微账号</dt><dd>{{ profile.wecomUserid ?? '—' }}</dd></div>
        </dl>

        <div v-if="editing" class="profile-edit">
          <FormInput v-model="form.displayName" label="姓名" />
          <FormInput v-model="form.email" label="邮箱" type="email" />
          <FormInput v-model="form.phone" label="电话" />
          <div class="profile-actions">
            <BaseButton type="button" variant="secondary" size="sm" @click="editing = false">
              取消
            </BaseButton>
            <BaseButton
              type="button"
              variant="primary"
              size="sm"
              :loading="saving"
              @click="saveProfile"
            >
              保存
            </BaseButton>
          </div>
        </div>
        <div v-else class="profile-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="startEdit">
            编辑资料
          </BaseButton>
        </div>
        <p v-if="profileNotice" class="profile-notice">{{ profileNotice }}</p>
      </BaseCard>

      <BaseCard title="修改密码">
        <div class="password-grid">
          <FormInput v-model="oldPassword" label="旧密码" type="password" />
          <FormInput v-model="newPassword" label="新密码" type="password" />
          <FormInput v-model="confirmPassword" label="确认新密码" type="password" />
        </div>
        <p class="password-strength">密码强度：{{ strength }}</p>
        <p v-if="passwordMismatch" class="profile-error" role="alert">
          两次输入的新密码不一致
        </p>
        <div class="profile-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="!canChangePassword"
            :loading="changingPassword"
            @click="submitPassword"
          >
            修改密码
          </BaseButton>
        </div>
        <p v-if="passwordNotice" class="profile-notice">{{ passwordNotice }}</p>
      </BaseCard>

      <BaseCard title="通知偏好">
        <label class="prefs-checkbox">
          <input v-model="prefs.quietHoursEnabled" type="checkbox" />
          <span>开启免打扰</span>
        </label>
        <div class="prefs-times">
          <label>
            <span>开始</span>
            <input
              v-model="prefs.quietStart"
              type="time"
              :disabled="!prefs.quietHoursEnabled"
            />
          </label>
          <label>
            <span>结束</span>
            <input
              v-model="prefs.quietEnd"
              type="time"
              :disabled="!prefs.quietHoursEnabled"
            />
          </label>
        </div>
        <div class="prefs-channels">
          <label class="prefs-checkbox">
            <input type="checkbox" checked disabled />
            <span>站内通知</span>
          </label>
          <label class="prefs-checkbox prefs-checkbox--disabled">
            <input v-model="prefs.channels.wecom" type="checkbox" disabled />
            <span>企微渠道（未启用）</span>
          </label>
        </div>
        <div class="profile-actions">
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :loading="prefsSaving"
            @click="savePrefs"
          >
            保存偏好
          </BaseButton>
        </div>
        <p v-if="prefsNotice" class="profile-notice">{{ prefsNotice }}</p>
      </BaseCard>
    </template>
  </section>
</template>

<style scoped>
.profile-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.profile-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.profile-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.profile-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.profile-grid dt {
  font-size: 10px;
  color: var(--muted);
}

.profile-grid dd {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--fg);
}

.profile-edit,
.password-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  margin-top: 10px;
}

.profile-actions {
  display: flex;
  justify-content: flex-end;
  gap: 7px;
  margin-top: 9px;
}

.profile-notice {
  margin-top: 7px;
  font-size: 10.5px;
  color: var(--state-success);
}

.profile-error {
  margin-top: 6px;
  font-size: 10.5px;
  color: var(--state-danger);
}

.password-strength {
  margin-top: 7px;
  font-size: 10.5px;
  color: var(--muted);
}

.prefs-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--fg-2);
}

.prefs-checkbox--disabled {
  color: var(--faint);
}

.prefs-times {
  display: flex;
  gap: 12px;
  margin-top: 9px;
  font-size: 10.5px;
  color: var(--muted);
}

.prefs-times input {
  height: 28px;
  margin-left: 5px;
  padding: 0 7px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg);
}

.prefs-channels {
  display: flex;
  gap: 16px;
  margin-top: 10px;
}
</style>
