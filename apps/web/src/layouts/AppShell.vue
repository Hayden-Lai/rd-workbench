<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import ThemeSwitcher from '../components/base/ThemeSwitcher.vue';
import { menuItems, type MenuItem } from '../config/menu';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getUnreadCount } from '../api/notifications';

const SIDEBAR_COLLAPSED_KEY = 'rdw-sidebar-collapsed';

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

const MENU_GROUP_TITLES: Record<string, string> = {
  dashboard: '工作',
  'my-work': '工作',
  'team-plan': '工作',
  'task-create': '工作',
  acceptance: '审批与结算',
  settlement: '审批与结算',
  'my-points': '审批与结算',
  notifications: '协作',
  'suggestions/view': '协作',
  'support/view': '协作',
  'content-demand': '协作',
  settings: '设置',
};

interface NavSection {
  id: string;
  title: string;
  items: MenuItem[];
}

const navSections = computed<NavSection[]>(() => {
  const sections: NavSection[] = [];
  const insertedGroups = new Set<string>();
  let currentTitle = '';
  let currentId = '';
  let currentItems: MenuItem[] = [];

  const flush = () => {
    if (currentItems.length === 0) {
      return;
    }
    sections.push({
      id: currentId || `section:${sections.length}`,
      title: currentTitle,
      items: currentItems,
    });
    currentItems = [];
  };

  for (const item of visibleMenuItems.value) {
    const groupTitle = MENU_GROUP_TITLES[item.key] ?? '';

    if (groupTitle) {
      if (!insertedGroups.has(groupTitle)) {
        flush();
        insertedGroups.add(groupTitle);
        currentTitle = groupTitle;
        currentId = `group:${groupTitle}`;
        currentItems = [item];
      } else if (currentTitle === groupTitle) {
        currentItems.push(item);
      } else {
        flush();
        currentTitle = groupTitle;
        currentId = `group:${groupTitle}`;
        currentItems = [item];
      }
      continue;
    }

    if (currentTitle !== '') {
      flush();
      currentTitle = '';
      currentId = `section:${sections.length}:${item.key}`;
      currentItems = [item];
    } else {
      if (currentItems.length === 0) {
        currentId = `section:${sections.length}:${item.key}`;
      }
      currentItems.push(item);
    }
  }

  flush();
  return sections;
});

const menuIconPaths: Record<string, string> = {
  dashboard: 'M3 10.75 12 3l9 7.75M5 9.5V21h14V9.5M9 21v-5h6v5',
  'my-work': 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 8h6M9 12h6M9 16h4',
  'team-plan': 'M17 20h4v-2a3 3 0 0 0-5.4-1.9M17 20h-4m4 0v-2m-4 2v-2M9 20H4v-2a3 3 0 0 1 5.4-1.9M9 20v-2M7 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'task-create': 'M12 5v14M5 12h14',
  acceptance: 'M5 12.5l4.5 4.5L19 7.5',
  settlement: 'M3 12h4l2-7 4 14 2-7h6',
  'my-points': 'M4 19V5m0 14h16M7 15l4-5 3 3 5-7',
  notifications: 'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0',
  'suggestions/view': 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.3V16h6v-.2c0-.9.4-1.7 1-2.3A6 6 0 0 0 12 3z',
  'support/view': 'M5 12a7 7 0 0 1 14 0v2.5M5 12v3H3v-3M19 12v3h2v-3M7 17h2m4 0h2',
  'content-demand': 'M6 2h9l5 5v15H6V2zM14 3v5h5M8 12h8M8 16h5',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
  'settings-users': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  'settings-roles': 'M12 3.5l7.5 4.5v8L12 20.5l-7.5-4.5v-8L12 3.5zM9 12l3 3 5-5',
  'settings-work-types': 'M4 6h16M6 10h4v8H6zM12 10h6v8h-6z',
  'settings-params': 'M4 8h16M4 16h16M7 8V4M17 8V4M7 16v4m10-4v4',
  'settings-calendar': 'M7 3v4M17 3v4M3 9h18M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  'settings-init': 'M12 3v18M16 7l4 2-4 8-4-8 4-2z',
  'settings-ai': 'M12 3a7 7 0 0 1 6 10H6a7 7 0 0 1 6-10zM9 16h6M10 20h4',
  profile: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  'task-detail': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zM14 2v6h6M16 13H8M16 17H8',
  'support/new': 'M12 5v14M5 12h14',
};

function getMenuIconPath(key: string): string {
  return menuIconPaths[key] ?? '';
}

function hasMenuIcon(key: string): boolean {
  return Boolean(menuIconPaths[key]);
}

function readSidebarCollapsed(): boolean {
  try {
    const stored = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return stored === 'true' || stored === '1';
  } catch {
    return false;
  }
}

const collapsed = ref(readSidebarCollapsed());

function toggleSidebar(): void {
  collapsed.value = !collapsed.value;
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed.value));
  } catch {
    // localStorage 不可用时仅应用内存状态
  }
}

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
  <div class="app-shell" :class="{ 'app-shell--collapsed': collapsed }">
    <aside
      class="app-shell__sidebar"
      :class="{ 'app-shell__sidebar--collapsed': collapsed }"
    >
      <div class="app-shell__brand">
        <span class="app-shell__brand-mark" aria-hidden="true">研</span>
        <span class="app-shell__brand-text">研发工作台</span>
      </div>

      <nav class="app-shell__nav" aria-label="主导航">
        <template v-for="section in navSections" :key="section.id">
          <div v-if="section.title" class="app-shell__nav-group-title">{{ section.title }}</div>
          <template v-for="item in section.items" :key="item.key">
            <template v-if="item.children && item.children.length > 0">
              <RouterLink
                v-for="child in item.children"
                :key="child.key"
                :to="child.path"
                class="app-shell__nav-item app-shell__nav-item--child"
                :title="collapsed ? child.label : undefined"
              >
                <svg
                  v-if="hasMenuIcon(child.key)"
                  class="app-shell__nav-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path :d="getMenuIconPath(child.key)" />
                </svg>
                <svg v-else class="app-shell__nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span class="app-shell__nav-label">{{ child.label }}</span>
              </RouterLink>
            </template>
            <RouterLink
              v-else
              :to="item.path"
              class="app-shell__nav-item"
              :title="collapsed ? item.label : undefined"
            >
              <svg
                v-if="hasMenuIcon(item.key)"
                class="app-shell__nav-icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path :d="getMenuIconPath(item.key)" />
              </svg>
              <svg v-else class="app-shell__nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span class="app-shell__nav-label">{{ item.label }}</span>
            </RouterLink>
          </template>
        </template>
      </nav>
    </aside>

    <div class="app-shell__body">
      <header class="app-shell__topbar">
        <div class="app-shell__topbar-left">
          <button
            type="button"
            class="app-shell__collapse-btn"
            :aria-label="collapsed ? '展开侧边栏' : '折叠侧边栏'"
            @click="toggleSidebar"
          >
            <svg class="ic ic-sm" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M4 12h10M4 18h16" />
            </svg>
          </button>
          <nav class="app-shell__breadcrumb" aria-label="面包屑">
            <span class="app-shell__breadcrumb-item">研发工作台</span>
            <span class="app-shell__breadcrumb-sep">/</span>
            <span class="app-shell__breadcrumb-item app-shell__breadcrumb-item--current app-shell__page-title">
              {{ pageTitle }}
            </span>
          </nav>
        </div>

        <div class="app-shell__actions">
          <RouterLink to="/notifications" class="app-shell__icon-btn" aria-label="消息中心">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0" />
            </svg>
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
              <span class="app-shell__user-name">
                {{ sessionStore.user?.displayName ?? sessionStore.user?.username ?? '未登录' }}
              </span>
              <span class="app-shell__user-role">{{ sessionStore.roles?.[0] ?? '用户' }}</span>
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
  gap: 20px;
  width: 216px;
  padding: 16px 12px;
  background: var(--sidebar);
  border-right: 1px solid var(--border);
  overflow-y: auto;
  transition: width var(--motion) var(--ease);
}

.app-shell--collapsed .app-shell__sidebar {
  width: 64px;
  padding-right: 10px;
  padding-left: 10px;
}

.app-shell__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 32px;
  padding: 0 8px;
}

.app-shell__brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: var(--r-sm);
  background: var(--accent);
  color: var(--accent-on);
  font-size: 14px;
  font-weight: 650;
}

.app-shell__brand-text {
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.app-shell--collapsed .app-shell__brand {
  justify-content: center;
  padding: 0;
}

.app-shell--collapsed .app-shell__brand-text {
  display: none;
}

.app-shell__nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.app-shell__nav-group-title {
  margin-top: 12px;
  padding: 0 10px 4px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.app-shell__nav-group-title:first-child {
  margin-top: 0;
}

.app-shell--collapsed .app-shell__nav-group-title {
  height: 1px;
  padding: 0;
  margin: 6px 8px;
  overflow: hidden;
  background: var(--border);
  color: transparent;
  font-size: 0;
}

.app-shell--collapsed .app-shell__nav-group-title:first-child {
  display: none;
}

.app-shell__nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
  padding: 0 10px;
  border-radius: var(--r-md);
  color: var(--fg-2);
  font-size: 13.5px;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__nav-item:hover {
  background: var(--surface-2);
  color: var(--fg);
  text-decoration: none;
}

.app-shell__nav-item.router-link-active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 500;
}

.app-shell__nav-item--child {
  height: 34px;
  padding-left: 16px;
  font-size: 13px;
}

.app-shell__nav-icon {
  width: 18px;
  height: 18px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.app-shell__nav-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-shell--collapsed .app-shell__nav-item {
  justify-content: center;
  padding: 0;
}

.app-shell--collapsed .app-shell__nav-item--child {
  padding: 0;
}

.app-shell--collapsed .app-shell__nav-label {
  display: none;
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
  padding: 0 24px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.app-shell__topbar-left {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
}

.app-shell__collapse-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: var(--r-md);
  color: var(--fg-2);
  transition:
    background var(--motion) var(--ease),
    color var(--motion) var(--ease);
}

.app-shell__collapse-btn:hover {
  background: var(--surface-2);
  color: var(--fg);
}

.app-shell__breadcrumb {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 13px;
  white-space: nowrap;
}

.app-shell__breadcrumb-sep {
  color: var(--border-strong);
}

.app-shell__breadcrumb-item--current {
  color: var(--fg);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
}

.app-shell__actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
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
  text-decoration: none;
}

.app-shell__badge {
  position: absolute;
  top: 1px;
  right: 0;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--radius-pill);
  background: var(--state-danger);
  color: var(--accent-on);
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
  text-align: center;
}

.app-shell__user-menu {
  position: relative;
}

.app-shell__user-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 10px;
  border-radius: var(--r-md);
  background: transparent;
  color: var(--fg);
  transition: background var(--motion) var(--ease);
}

.app-shell__user-menu-trigger:hover {
  background: var(--surface-2);
}

.app-shell__user-name {
  font-size: 12.5px;
  font-weight: 550;
}

.app-shell__user-role {
  padding: 2px 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.app-shell__user-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 20;
  display: flex;
  min-width: 140px;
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
  text-decoration: none;
}

.app-shell__user-dropdown-item--danger {
  color: var(--state-danger);
}

.app-shell__main {
  min-width: 0;
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}
</style>
