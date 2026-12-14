<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import BaseError from '../../components/base/BaseError.vue';
import { usePermission } from '../../composables/usePermission';

const route = useRoute();
const router = useRouter();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('settings.view'));

const groups = [
  {
    title: '用户与权限',
    items: [
      { label: '用户管理', path: '/settings/users' },
      { label: '组织单元', path: '/settings/org-units' },
      { label: '角色与权限', path: '/settings/roles' },
    ],
  },
  {
    title: '规则与配置',
    items: [
      { label: '工作类型', path: '/settings/work-types' },
      { label: '规则参数', path: '/settings/params' },
      { label: '工作日历', path: '/settings/calendar' },
    ],
  },
  {
    title: '系统',
    items: [{ label: '初始化', path: '/settings/init' }],
  },
];

onMounted(() => {
  if (!canView.value) {
    void router.replace('/403');
  }
});
</script>

<template>
  <section class="settings-layout">
    <BaseError v-if="!canView" description="无权限访问设置台（403）" />
    <template v-else>
      <aside class="settings-nav">
        <div v-for="group in groups" :key="group.title" class="settings-group">
          <div class="settings-group-title">{{ group.title }}</div>
          <RouterLink
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="settings-nav-item"
            :class="{ 'settings-nav-item--active': route.path === item.path }"
          >
            {{ item.label }}
          </RouterLink>
        </div>
      </aside>
      <div class="settings-content">
        <RouterView />
      </div>
    </template>
  </section>
</template>

<style scoped>
.settings-layout {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.settings-nav {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settings-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings-group-title {
  padding: 0 7px 3px;
  font-size: 10px;
  color: var(--faint);
}

.settings-nav-item {
  padding: 6px 7px;
  border-radius: var(--r-sm);
  font-size: 11.5px;
  color: var(--fg-2);
  text-decoration: none;
}

.settings-nav-item:hover {
  background: var(--surface-2);
}

.settings-nav-item--active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.settings-content {
  min-width: 0;
}
</style>
