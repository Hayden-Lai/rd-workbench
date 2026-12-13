<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import ThemeSwitcher from '../components/base/ThemeSwitcher.vue';
import { menuItems, type MenuItem } from '../config/menu';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getUnreadCount } from '../api/notifications';

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const pageTitle = computed(() => {
  const title = route.meta.title;
  return typeof title === 'string' ? title : '研发工作台';
});

const userMenuOpen = ref(false);

const unreadCount = ref(0);
const badgeText = computed(() =>
  unreadCount.value > 99 ? '99+' : String(unreadCount.value),
);

let unreadTimer: ReturnType<typeof setInterval> | null = null;

async function refreshUnread(): Promise<void> {
  try {
    const response = await getUnreadCount();
    unreadCount.value = response.count;
  } catch {
    // 角标轮询失败不影响页面使用。
  }
}

onMounted(async () => {
  await refreshUnread();
  unreadTimer = setInterval(() => {
    void refreshUnread();
  }, 30000);
});

onUnmounted(() => {
  if (unreadTimer !== null) {
    clearInterval(unreadTimer);
    unreadTimer = null;
  }
});

function canSee(item: MenuItem): boolean {
  if (item.hidden === true) {
    return false;
  }
  if (!item.permission) {
    return true;
  }
  return hasPermission(item.permission);
}

function filterMenu(items: MenuItem[]): MenuItem[] {
  return items
    .filter(canSee)
    .map((item) => {
      if (item.children && item.children.length > 0) {
        return { ...item, children: filterMenu(item.children) };
      }
      return item;
    })
    .filter((item) => !item.children || item.children.length > 0);
}

const visibleMenuItems = computed(() => filterMenu(menuItems));

function toggleUserMenu(): void {
  userMenuOpen.value = !userMenuOpen.value;
}

function closeUserMenu(): void {
  userMenuOpen.value = false;
}

async function handleLogout(): Promise<void> {
  closeUserMenu();
  await sessionStore.logout();
  await router.replace('/login');
}
</script>

<template>
  <div class="app-shell">
    <aside class="app-shell__sidebar">
      <div class="app-shell__brand">研发工作台</div>
      <nav class="app-shell__nav" aria-label="主导航">
        <template v-for="item in visibleMenuItems" :key="item.key">
          <RouterLink
            v-if="!item.children || item.children.length === 0"
            :to="item.path"
            class="app-shell__nav-item"
          >
            {{ item.label }}
          </RouterLink>
          <div v-else class="app-shell__nav-group">
            <div class="app-shell__nav-group-title">{{ item.label }}</div>
            <RouterLink
              v-for="child in item.children"
              :key="child.key"
              :to="child.path"
              class="app-shell__nav-item app-shell__nav-item--child"
            >
              {{ child.label }}
            </RouterLink>
          </div>
        </template>
      </nav>
    </aside>

    <div class="app-shell__body">
      <header class="app-shell__topbar">
        <div class="app-shell__page-title">{{ pageTitle }}</div>
        <div class="app-shell__actions">
          <RouterLink to="/notifications" class="app-shell__icon-btn" aria-label="消息中心">
            <span class="app-shell__icon-dot" aria-hidden="true"></span>
            <span v-if="unreadCount > 0" class="app-shell__badge">{{ badgeText }}</span>
          </RouterLink>
          <ThemeSwitcher />
          <div class="app-shell__user-menu">
            <button
              type="button"
              class="app-shell__user-menu-trigger"
              :aria-expanded="userMenuOpen"
              @click="toggleUserMenu"
            >
              {{ sessionStore.user?.displayName ?? sessionStore.user?.username ?? '未登录' }}
            </button>
            <div v-if="userMenuOpen" class="app-shell__user-dropdown">
              <RouterLink
                to="/profile"
                class="app-shell__user-dropdown-item"
                @click="closeUserMenu"
              >
                个人中心
              </RouterLink>
              <button
                type="button"
                class="app-shell__user-dropdown-item app-shell__user-dropdown-item--danger"
                @click="handleLogout"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </header>

      <main class="app-shell__main">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  min-height: 100vh;
  background: var(--bg);
  color: var(--fg);
}

.app-shell__sidebar {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 16px;
  width: 220px;
  padding: 14px;
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.app-shell__brand {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.app-shell__nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.app-shell__nav-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
}

.app-shell__nav-group-title {
  padding: 4px 8px;
  font-size: 11px;
  color: var(--muted);
}

.app-shell__nav-item {
  display: flex;
  align-items: center;
  height: 34px;
  padding: 0 8px;
  border-radius: var(--r-md);
  color: var(--fg-2);
  font-size: 12.5px;
  text-decoration: none;
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__nav-item:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.app-shell__nav-item--child {
  height: 30px;
  padding-left: 18px;
  font-size: 12px;
}

.app-shell__body {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.app-shell__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  padding: 0 16px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.app-shell__page-title {
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.005em;
}

.app-shell__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.app-shell__icon-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--r-md);
  color: var(--fg-2);
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__icon-btn:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.app-shell__icon-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.app-shell__badge {
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  border-radius: var(--radius-pill);
  background: var(--state-danger);
  color: var(--accent-on);
  font-size: 10px;
  font-weight: 600;
  line-height: 15px;
  text-align: center;
}

.app-shell__user-menu {
  position: relative;
}

.app-shell__user-menu-trigger {
  height: 32px;
  padding: 0 10px;
  border-radius: var(--r-md);
  background: transparent;
  color: var(--fg);
  font-size: 12.5px;
  transition: background var(--motion) var(--ease);
}

.app-shell__user-menu-trigger:hover {
  background: var(--surface-2);
}

.app-shell__user-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  display: flex;
  min-width: 130px;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  box-shadow: var(--shadow-pop);
}

.app-shell__user-dropdown-item {
  display: flex;
  align-items: center;
  height: 30px;
  padding: 0 8px;
  border-radius: var(--r-md);
  color: var(--fg-2);
  font-size: 12px;
  text-decoration: none;
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__user-dropdown-item:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.app-shell__user-dropdown-item--danger {
  color: var(--state-danger);
}

.app-shell__main {
  flex: 1;
  padding: 18px;
  overflow-y: auto;
}
</style>
