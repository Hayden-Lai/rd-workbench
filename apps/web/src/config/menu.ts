export interface MenuItem {
  key: string;
  label: string;
  icon?: string;
  path: string;
  permission?: string;
  children?: MenuItem[];
  hidden?: boolean;
}

export const menuItems: MenuItem[] = [
  {
    key: 'dashboard',
    label: '工作台',
    path: '/dashboard',
    permission: 'workbench.view',
  },
  {
    key: 'my-work',
    label: '我的计划与任务',
    path: '/my-work',
    permission: 'mywork.view',
  },
  {
    key: 'team-plan',
    label: '团队计划',
    path: '/team-plan',
    permission: 'team_plan.view',
  },
  {
    key: 'task-create',
    label: '新建任务',
    path: '/tasks/new',
    permission: 'task.create',
  },
  {
    key: 'task-detail',
    label: '任务详情',
    path: '/tasks/:id',
    permission: 'mywork.view',
    hidden: true,
  },
  {
    key: 'acceptance',
    label: '验收中心',
    path: '/acceptance',
    permission: 'acceptance.review',
  },
  {
    key: 'settlement',
    label: '结算中心',
    path: '/settlement',
    permission: 'settlement.view',
  },
  {
    key: 'my-points',
    label: '我的积分与结算',
    path: '/my-points',
    permission: 'points.view',
  },
  {
    key: 'notifications',
    label: '消息中心',
    path: '/notifications',
    permission: 'notification.view',
  },
  {
    key: 'suggestions/view',
    label: '工作建议',
    path: '/suggestions',
    permission: 'suggestions.view',
  },
  {
    key: 'support/view',
    label: '支持中心',
    path: '/support',
    permission: 'support.view',
  },
  {
    key: 'content-demand',
    label: '内容需求',
    path: '/content-demand',
    permission: 'content.request.view',
  },
  {
    key: 'support/new',
    label: '新建支持单',
    path: '/support/new',
    permission: 'support.create',
    hidden: true,
  },
  {
    key: 'profile',
    label: '个人中心',
    path: '/profile',
  },
  {
    key: 'settings',
    label: '设置',
    path: '/settings/users',
    permission: 'settings.view',
    children: [
      {
        key: 'settings-users',
        label: '用户管理',
        path: '/settings/users',
        permission: 'user.manage',
      },
      {
        key: 'settings-roles',
        label: '角色与权限',
        path: '/settings/roles',
        permission: 'role.manage',
      },
      {
        key: 'settings-work-types',
        label: '工作类型',
        path: '/settings/work-types',
        permission: 'config.admin',
      },
      {
        key: 'settings-params',
        label: '规则参数',
        path: '/settings/params',
        permission: 'config.admin',
      },
      {
        key: 'settings-calendar',
        label: '工作日历',
        path: '/settings/calendar',
        permission: 'config.admin',
      },
      {
        key: 'settings-init',
        label: '初始化',
        path: '/settings/init',
        permission: 'config.admin',
      },
      {
        key: 'settings-ai',
        label: 'AI 设置',
        path: '/settings/ai',
        permission: 'settings.ai',
      },
    ],
  },
];
