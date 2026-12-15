import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router';
import AppShell from '../layouts/AppShell.vue';
import { useSessionStore } from '../stores/session';

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('../views/ForbiddenView.vue'),
    meta: { public: true, title: '无权限访问' },
  },
  {
    path: '/',
    component: AppShell,
    redirect: '/dashboard',
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { title: '工作台', permission: 'workbench.view' },
      },
      {
        path: 'my-work',
        name: 'my-work',
        component: () => import('../views/MyWorkView.vue'),
        meta: { title: '我的计划与任务', permission: 'mywork.view' },
      },
      {
        path: 'team-plan',
        name: 'team-plan',
        component: () => import('../views/TeamPlanView.vue'),
        meta: { title: '团队计划', permission: 'team_plan.view' },
      },
      {
        path: 'tasks/new',
        name: 'task-new',
        component: () => import('../views/NewTaskView.vue'),
        meta: { title: '新建任务', permission: 'task.create' },
      },
      {
        path: 'tasks/:id',
        name: 'task-detail',
        component: () => import('../views/TaskDetailView.vue'),
        meta: { title: '任务详情', permission: 'mywork.view' },
      },
      {
        path: 'acceptance',
        name: 'acceptance',
        component: () => import('../views/AcceptanceView.vue'),
        meta: { title: '验收中心', permission: 'acceptance.review' },
      },
      {
        path: 'settlement',
        name: 'settlement',
        component: () => import('../views/SettlementView.vue'),
        meta: { title: '结算中心', permission: 'settlement.view' },
      },
      {
        path: 'my-points',
        name: 'my-points',
        component: () => import('../views/MyPointsView.vue'),
        meta: { title: '我的积分与结算', permission: 'points.view' },
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: () => import('../views/NotificationsView.vue'),
        meta: { title: '消息中心', permission: 'notification.view' },
      },
      {
        path: 'suggestions',
        name: 'suggestions',
        component: () => import('../views/SuggestionsView.vue'),
        meta: { title: '工作建议', permission: 'suggestions.view' },
      },
      {
        path: 'support',
        name: 'support',
        component: () => import('../views/support/SupportListView.vue'),
        meta: { title: '支持中心', permission: 'support.view' },
      },
      {
        path: 'support/new',
        name: 'support-new',
        component: () => import('../views/support/SupportNewView.vue'),
        meta: { title: '新建支持单', permission: 'support.create' },
      },
      {
        path: 'support/:id',
        name: 'support-detail',
        component: () => import('../views/support/SupportDetailView.vue'),
        meta: { title: '支持单详情', permission: 'support.view' },
      },
      {
        path: 'content-demand',
        name: 'content-demand',
        component: () => import('../views/ContentDemandView.vue'),
        meta: { title: '内容需求', permission: 'content.request.view' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { title: '个人中心', requiresAuth: true },
      },
      {
        path: 'settings',
        component: () => import('../views/settings/SettingsLayout.vue'),
        meta: { title: '设置', permission: 'settings.view' },
        children: [
          {
            path: '',
            redirect: '/settings/users',
          },
          {
            path: 'users',
            name: 'settings-users',
            component: () => import('../views/settings/UsersView.vue'),
            meta: { title: '用户管理', permission: 'user.manage' },
          },
          {
            path: 'org-units',
            name: 'settings-org-units',
            component: () => import('../views/settings/OrgUnitsView.vue'),
            meta: { title: '组织管理', permission: 'user.manage' },
          },
          {
            path: 'roles',
            name: 'settings-roles',
            component: () => import('../views/settings/RolesView.vue'),
            meta: { title: '角色与权限', permission: 'role.manage' },
          },
          {
            path: 'work-types',
            name: 'settings-work-types',
            component: () => import('../views/settings/WorkTypesView.vue'),
            meta: { title: '工作类型', permission: 'config.admin' },
          },
          {
            path: 'params',
            name: 'settings-params',
            component: () => import('../views/settings/ParamsView.vue'),
            meta: { title: '规则参数', permission: 'config.admin' },
          },
          {
            path: 'calendar',
            name: 'settings-calendar',
            component: () => import('../views/settings/CalendarView.vue'),
            meta: { title: '工作日历', permission: 'config.admin' },
          },
          {
            path: 'init',
            name: 'settings-init',
            component: () => import('../views/settings/InitView.vue'),
            meta: { title: '初始化', permission: 'config.admin' },
          },
          {
            path: 'ai',
            name: 'settings-ai',
            component: () => import('../views/settings/AiSettingsView.vue'),
            meta: { title: 'AI 设置', permission: 'settings.ai' },
          },
        ],
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
];

export function createAppRouter(history: RouterHistory) {
  const router = createRouter({
    history,
    routes,
  });

  router.beforeEach(async (to) => {
    const sessionStore = useSessionStore();

    if (to.meta.public === true) {
      return true;
    }

    if (!sessionStore.isLoggedIn) {
      try {
        await sessionStore.fetchMe();
      } catch {
        return { path: '/login', query: { redirect: to.fullPath } };
      }

      if (!sessionStore.isLoggedIn) {
        return { path: '/login', query: { redirect: to.fullPath } };
      }
    }

    if (typeof to.meta.permission === 'string' && !sessionStore.hasPermission(to.meta.permission)) {
      return { path: '/403' };
    }

    return true;
  });

  return router;
}

export const router = createAppRouter(createWebHistory());

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    public?: boolean;
    permission?: string;
    requiresAuth?: boolean;
  }
}
