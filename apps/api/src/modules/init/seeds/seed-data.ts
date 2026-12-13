import type { DataScope, RoleCode } from '@rdw/shared';

import type { Queryable } from '../../../db/types';

// ---------- 权限与角色（TK-33） ----------

interface PermissionSeed {
  code: string;
  name: string;
  menuKey: string;
  actionKey: string;
  manualCode: string;
  groupName: string;
  sensitive: boolean;
  defaultRoles: readonly RoleCode[];
}

const PERMISSION_SEEDS: readonly PermissionSeed[] = [
  {
    code: 'workbench.view',
    name: '工作台',
    menuKey: 'workbench',
    actionKey: 'view',
    manualCode: 'workbench.view',
    groupName: '工作与计划',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'mywork.view',
    name: '我的计划与任务',
    menuKey: 'mywork',
    actionKey: 'view',
    manualCode: 'mywork.view',
    groupName: '工作与计划',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'suggestions.view',
    name: '工作建议',
    menuKey: 'suggestions',
    actionKey: 'view',
    manualCode: 'suggestions.view',
    groupName: '工作与计划',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'task.create',
    name: '新建任务',
    menuKey: 'new-task',
    actionKey: 'create',
    manualCode: 'task.create',
    groupName: '工作与计划',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'task.evidence',
    name: '提交任务证据',
    menuKey: 'mywork',
    actionKey: 'evidence',
    manualCode: 'task.evidence',
    groupName: '工作与计划',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'task.progress',
    name: '更新任务进度',
    menuKey: 'mywork',
    actionKey: 'progress',
    manualCode: 'task.progress',
    groupName: '工作与计划',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'team_plan.view',
    name: '组内/团队计划与任务',
    menuKey: 'team-plan',
    actionKey: 'view',
    manualCode: 'team_plan.view',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'plan.lock',
    name: '编制/锁定月度计划',
    menuKey: 'team-plan',
    actionKey: 'lock',
    manualCode: 'plan.lock',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'team.manage',
    name: '团队管理',
    menuKey: 'team-admin',
    actionKey: 'view',
    manualCode: 'team.manage',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'cycle.approve',
    name: '审批周期变更',
    menuKey: 'team-plan',
    actionKey: 'cycle-approve',
    manualCode: 'cycle.approve',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'cycle.adjust',
    name: '直接调整任务周期',
    menuKey: 'team-plan',
    actionKey: 'cycle-adjust',
    manualCode: 'cycle.adjust',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'acceptance.review',
    name: '验收/抽查',
    menuKey: 'acceptance',
    actionKey: 'review',
    manualCode: 'acceptance.review',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'settlement.view',
    name: '结算中心',
    menuKey: 'settlement',
    actionKey: 'view',
    manualCode: 'settlement.view',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'settlement.publish',
    name: '发布结算',
    menuKey: 'settlement',
    actionKey: 'publish',
    manualCode: 'settlement.publish',
    groupName: '团队运营',
    sensitive: true,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'settlement.unlock',
    name: '解锁结算',
    menuKey: 'settlement',
    actionKey: 'unlock',
    manualCode: 'settlement.unlock',
    groupName: '团队运营',
    sensitive: true,
    defaultRoles: ['boss'],
  },
  {
    code: 'anomaly.view',
    name: '异常看板',
    menuKey: 'anomalies',
    actionKey: 'view',
    manualCode: 'anomaly.view',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'anomaly.record',
    name: '记录异常',
    menuKey: 'anomalies',
    actionKey: 'record',
    manualCode: 'anomaly.record',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'appeal.view',
    name: '申诉与调分（入口）',
    menuKey: 'appeals',
    actionKey: 'view',
    manualCode: 'appeal.view',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'appeal.handle',
    name: '处理申诉',
    menuKey: 'appeals',
    actionKey: 'appeal-handle',
    manualCode: 'appeal.handle',
    groupName: '团队运营',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'project.view',
    name: '项目',
    menuKey: 'projects',
    actionKey: 'view',
    manualCode: 'project.view',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'project.create',
    name: '新建项目',
    menuKey: 'projects',
    actionKey: 'project-create',
    manualCode: 'project.create',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'project.edit',
    name: '编辑项目',
    menuKey: 'projects',
    actionKey: 'project-edit',
    manualCode: 'project.edit',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'project.delete',
    name: '删除项目（软删）',
    menuKey: 'projects',
    actionKey: 'project-delete',
    manualCode: 'project.delete',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'project.review',
    name: '项目评审',
    menuKey: 'projects',
    actionKey: 'project-review',
    manualCode: 'project.review',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'project.task',
    name: '项目内任务',
    menuKey: 'projects',
    actionKey: 'project-task',
    manualCode: 'project.task',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'project.member',
    name: '项目成员',
    menuKey: 'projects',
    actionKey: 'project-member',
    manualCode: 'project.member',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'project.milestone',
    name: '项目里程碑',
    menuKey: 'projects',
    actionKey: 'project-milestone',
    manualCode: 'project.milestone',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'project.risk',
    name: '项目风险',
    menuKey: 'projects',
    actionKey: 'project-risk',
    manualCode: 'project.risk',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'project.archive',
    name: '项目归档',
    menuKey: 'projects',
    actionKey: 'project-archive',
    manualCode: 'project.archive',
    groupName: '项目管理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'content.pool.view',
    name: '内容团队池',
    menuKey: 'content-pool',
    actionKey: 'view',
    manualCode: 'content.pool.view',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'community.view',
    name: '我的社区',
    menuKey: 'community',
    actionKey: 'view',
    manualCode: 'community.view',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'support.view',
    name: '支持中心/我提交的支持单',
    menuKey: 'support',
    actionKey: 'view',
    manualCode: 'support.view',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'support.create',
    name: '提交支持单',
    menuKey: 'support',
    actionKey: 'support-create',
    manualCode: 'support.create',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'support.delete',
    name: '删除支持单',
    menuKey: 'support',
    actionKey: 'support-delete',
    manualCode: 'support.delete',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'support.evaluate',
    name: '支持单评估',
    menuKey: 'support',
    actionKey: 'support-evaluate',
    manualCode: 'support.evaluate',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'support.review',
    name: '支持单审核',
    menuKey: 'support',
    actionKey: 'support-review',
    manualCode: 'support.review',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'support.assign',
    name: '支持单指派',
    menuKey: 'support',
    actionKey: 'support-assign',
    manualCode: 'support.assign',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'support.claim',
    name: '支持单认领',
    menuKey: 'support',
    actionKey: 'support-claim',
    manualCode: 'support.claim',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'content.request.view',
    name: '内容需求',
    menuKey: 'content-demand',
    actionKey: 'view',
    manualCode: 'content.request.view',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'content.request.create',
    name: '提交内容需求',
    menuKey: 'content-demand',
    actionKey: 'content-demand-create',
    manualCode: 'content.request.create',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'content.request.delete',
    name: '删除内容需求',
    menuKey: 'content-demand',
    actionKey: 'content-demand-delete',
    manualCode: 'content.request.delete',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'content.request.review',
    name: '内容需求评估',
    menuKey: 'content-demand',
    actionKey: 'content-demand-evaluate',
    manualCode: 'content.request.review',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'content.request.approve',
    name: '内容需求审核',
    menuKey: 'content-demand',
    actionKey: 'content-demand-review',
    manualCode: 'content.request.approve',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'content.request.assign',
    name: '内容需求指派',
    menuKey: 'content-demand',
    actionKey: 'content-demand-assign',
    manualCode: 'content.request.assign',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'content.request.claim',
    name: '内容需求认领',
    menuKey: 'content-demand',
    actionKey: 'content-demand-claim',
    manualCode: 'content.request.claim',
    groupName: '内容与支持',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'overview.view',
    name: '经营总览',
    menuKey: 'overview',
    actionKey: 'view',
    manualCode: 'overview.view',
    groupName: '经营与治理',
    sensitive: false,
    defaultRoles: ['boss'],
  },
  {
    code: 'report.view',
    name: '报表',
    menuKey: 'reports',
    actionKey: 'view',
    manualCode: 'report.view',
    groupName: '经营与治理',
    sensitive: false,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'settings.view',
    name: '系统设置',
    menuKey: 'settings',
    actionKey: 'view',
    manualCode: 'settings.view',
    groupName: '经营与治理',
    sensitive: false,
    defaultRoles: ['boss'],
  },
  {
    code: 'config.admin',
    name: '规则/参数/工作类型配置',
    menuKey: 'settings',
    actionKey: 'config-admin',
    manualCode: 'config.admin',
    groupName: '经营与治理',
    sensitive: true,
    defaultRoles: ['boss'],
  },
  {
    code: 'user.manage',
    name: '用户管理',
    menuKey: 'settings',
    actionKey: 'user-manage',
    manualCode: 'user.manage',
    groupName: '经营与治理',
    sensitive: true,
    defaultRoles: ['boss'],
  },
  {
    code: 'points.view',
    name: '我的积分与结算',
    menuKey: 'points',
    actionKey: 'view',
    manualCode: 'points.view',
    groupName: '个人',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'notification.view',
    name: '消息中心',
    menuKey: 'notification-center',
    actionKey: 'view',
    manualCode: 'notification.view',
    groupName: '个人',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'profile.view',
    name: '个人中心',
    menuKey: 'profile',
    actionKey: 'view',
    manualCode: 'profile.view',
    groupName: '个人',
    sensitive: false,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'score.self',
    name: '个人分数明细（仅本人）',
    menuKey: 'field',
    actionKey: 'score.self',
    manualCode: 'score.self',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager'],
  },
  {
    code: 'score.team',
    name: '团队分数汇总',
    menuKey: 'field',
    actionKey: 'score.team',
    manualCode: 'score.team',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss', 'group_leader', 'manager'],
  },
  {
    code: 'score.view.group',
    name: '查看本组个人分数',
    menuKey: 'field',
    actionKey: 'score.view.group',
    manualCode: 'score.view.group',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss', 'group_leader'],
  },
  {
    code: 'score.view.team',
    name: '查看团队个人分数',
    menuKey: 'field',
    actionKey: 'score.view.team',
    manualCode: 'score.view.team',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'score.view.all',
    name: '查看全部个人分数',
    menuKey: 'field',
    actionKey: 'score.view.all',
    manualCode: 'score.view.all',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss'],
  },
  {
    code: 'score.adjust',
    name: '调分',
    menuKey: 'field',
    actionKey: 'score.adjust',
    manualCode: 'score.adjust',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'export.personal',
    name: '导出个人数据',
    menuKey: 'field',
    actionKey: 'export.personal',
    manualCode: 'export.personal',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss', 'engineer', 'group_leader', 'manager', 'sales_ops'],
  },
  {
    code: 'export.team',
    name: '导出团队数据',
    menuKey: 'field',
    actionKey: 'export.team',
    manualCode: 'export.team',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss', 'manager'],
  },
  {
    code: 'audit.view',
    name: '查看审计日志',
    menuKey: 'field',
    actionKey: 'audit.view',
    manualCode: 'audit.view',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss'],
  },
  {
    code: 'role.manage',
    name: '角色与权限管理',
    menuKey: 'field',
    actionKey: 'role.manage',
    manualCode: 'role.manage',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss'],
  },
  {
    code: 'backup.restore',
    name: '备份恢复',
    menuKey: 'field',
    actionKey: 'backup.restore',
    manualCode: 'backup.restore',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss'],
  },
  {
    code: 'settings.ai',
    name: 'AI 设置',
    menuKey: 'field',
    actionKey: 'settings.ai',
    manualCode: 'settings.ai',
    groupName: '字段权限',
    sensitive: true,
    defaultRoles: ['boss'],
  },
];

function permissionCodesForRole(role: RoleCode): readonly string[] {
  return PERMISSION_SEEDS.filter((seed) => seed.defaultRoles.includes(role)).map(
    (seed) => seed.code,
  );
}

interface RoleSeed {
  code: RoleCode;
  name: string;
  description: string;
  dataScope: DataScope;
  isDefault: true;
  isImmutable: boolean;
  isActive: true;
  permissionCodes: readonly string[];
}

const ROLE_SEEDS: readonly RoleSeed[] = [
  {
    code: 'boss',
    name: 'BOSS',
    description: '公司负责人，拥有全部权限与全部数据范围',
    dataScope: 'all',
    isDefault: true,
    isImmutable: true,
    isActive: true,
    permissionCodes: permissionCodesForRole('boss'),
  },
  {
    code: 'manager',
    name: '研发经理',
    description: '研发经理，负责团队计划、验收、结算与项目管理',
    dataScope: 'team',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('manager'),
  },
  {
    code: 'group_leader',
    name: '研发组长',
    description: '研发组长，负责本组计划、验收与团队管理',
    dataScope: 'group',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('group_leader'),
  },
  {
    code: 'engineer',
    name: '工程师',
    description: '工程师，负责本人任务与积分',
    dataScope: 'self',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('engineer'),
  },
  {
    code: 'sales_ops',
    name: '销售',
    description: '销售，负责客户支持单与内容需求',
    dataScope: 'related',
    isDefault: true,
    isImmutable: false,
    isActive: true,
    permissionCodes: permissionCodesForRole('sales_ops'),
  },
];

const UPSERT_PERMISSION_SQL = `
  INSERT INTO permission (code, menu_key, action_key, manual_code, group_name, sensitive)
  VALUES ($1, $2, $3, $4, $5, $6)
  ON CONFLICT (code) DO UPDATE SET
    menu_key = EXCLUDED.menu_key,
    action_key = EXCLUDED.action_key,
    manual_code = EXCLUDED.manual_code,
    group_name = EXCLUDED.group_name,
    sensitive = EXCLUDED.sensitive,
    updated_at = now()
`;

const INSERT_ROLE_SQL = `
  INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
  VALUES ($1, $2, $3, $4, $5, $6, $7)
  ON CONFLICT (code) DO NOTHING
`;

const INSERT_ROLE_PERMISSION_SQL = `
  INSERT INTO role_permission (role_id, permission_id)
  SELECT r.id, p.id
    FROM role r, permission p
   WHERE r.code = $1
     AND p.code = ANY($2::text[])
  ON CONFLICT DO NOTHING
`;

export async function seedRoles(q: Queryable): Promise<void> {
  for (const permission of PERMISSION_SEEDS) {
    await q.query(UPSERT_PERMISSION_SQL, [
      permission.code,
      permission.menuKey,
      permission.actionKey,
      permission.manualCode,
      permission.groupName,
      permission.sensitive,
    ]);
  }

  for (const role of ROLE_SEEDS) {
    await q.query(INSERT_ROLE_SQL, [
      role.code,
      role.name,
      role.description,
      role.dataScope,
      role.isDefault,
      role.isImmutable,
      role.isActive,
    ]);
  }

  for (const role of ROLE_SEEDS) {
    await q.query(INSERT_ROLE_PERMISSION_SQL, [role.code, [...role.permissionCodes]]);
  }
}

// ---------- 工作类型（TK-33） ----------

interface WorkTypeSeed {
  code: string;
  category: 'A' | 'B' | 'C' | 'D';
  name: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: 'full' | 'sample';
  isSystem: boolean;
  isActive: boolean;
}

// 需求 §5.1 的 19 个默认工作类型（A3 + B3 + C12 + D1）。
const WORK_TYPE_SEEDS: WorkTypeSeed[] = [
  { code: 'A_S', category: 'A', name: '小任务', fixedPoints: 7, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'A_M', category: 'A', name: '中任务', fixedPoints: 13, defaultDays: 2, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'A_L', category: 'A', name: '大任务', fixedPoints: 20, defaultDays: 3.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'B_S1', category: 'B', name: 'S1 支持', fixedPoints: 3, defaultDays: 0.5, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'B_S2', category: 'B', name: 'S2 支持', fixedPoints: 7, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'B_S2L', category: 'B', name: 'S2L 支持', fixedPoints: 13, defaultDays: 2, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_TUTORIAL', category: 'C', name: '教程', fixedPoints: 8, defaultDays: 1.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_DEEP', category: 'C', name: '深度文章', fixedPoints: 10, defaultDays: 1.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_EXAMPLE', category: 'C', name: '示例工程', fixedPoints: 8, defaultDays: 1.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_WIKI', category: 'C', name: 'WIKI', fixedPoints: 4, defaultDays: 0.5, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'C_FAQ', category: 'C', name: 'FAQ', fixedPoints: 2, defaultDays: 0.5, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'C_TROUBLE', category: 'C', name: '排障指南', fixedPoints: 6, defaultDays: 1, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_VIDEO', category: 'C', name: '视频', fixedPoints: 8, defaultDays: 1.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_CASE', category: 'C', name: '客户案例', fixedPoints: 6, defaultDays: 1, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_TEST', category: 'C', name: '测试报告', fixedPoints: 5, defaultDays: 1, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_TOOL', category: 'C', name: '工具/脚本', fixedPoints: 5, defaultDays: 1, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_MAINT', category: 'C', name: '内容维护', fixedPoints: 2, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_SHARE', category: 'C', name: '内部分享', fixedPoints: 3, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'D_COMMUNITY', category: 'D', name: '社区互动', fixedPoints: 3, defaultDays: 0.5, acceptMode: 'sample', isSystem: true, isActive: true },
];

const UPSERT_WORK_TYPE_SQL = `
  INSERT INTO work_type (code, category, name, fixed_points, default_days, accept_mode, is_system, is_active)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  ON CONFLICT (code) DO UPDATE SET
    category = EXCLUDED.category,
    name = EXCLUDED.name,
    fixed_points = EXCLUDED.fixed_points,
    default_days = EXCLUDED.default_days,
    accept_mode = EXCLUDED.accept_mode,
    is_system = EXCLUDED.is_system,
    is_active = EXCLUDED.is_active,
    updated_at = now()
`;

export async function seedWorkTypes(q: Queryable): Promise<void> {
  for (const workType of WORK_TYPE_SEEDS) {
    await q.query(UPSERT_WORK_TYPE_SQL, [
      workType.code,
      workType.category,
      workType.name,
      workType.fixedPoints,
      workType.defaultDays,
      workType.acceptMode,
      workType.isSystem,
      workType.isActive,
    ]);
  }
}

// ---------- 规则参数（TK-33） ----------

interface ParamSeed {
  key: string;
  value: unknown;
  effectiveMonth: string;
  description: string;
}

const PARAM_SEEDS: ParamSeed[] = [
  { key: 'a_target', value: { engineer: 45, lead: 40, manager: 40, boss: 30 }, effectiveMonth: '2026-12', description: 'A 类工作目标分（按角色）' },
  { key: 'b_target', value: { normal: 15, low_support: 5 }, effectiveMonth: '2026-12', description: 'B 类工作目标分（普通/低支持）' },
  { key: 'c_target', value: { normal: 5, low_support: 4 }, effectiveMonth: '2026-12', description: 'C 类工作目标分（普通/低支持）' },
  { key: 'd_target', value: 3, effectiveMonth: '2026-12', description: 'D 类工作目标分' },
  { key: 'sample_rate', value: 0.2, effectiveMonth: '2026-12', description: '抽检比例（20%）' },
  { key: 'cross_month_cap', value: 0.8, effectiveMonth: '2026-12', description: '跨月预分上限（80%）' },
  { key: 'buffer_rate', value: 0.1, effectiveMonth: '2026-12', description: '缓冲比例（10%）' },
  { key: 'cycle_change_max_count', value: 3, effectiveMonth: '2026-12', description: '周期变更最多次数' },
  { key: 'cycle_change_min_reason_chars', value: 20, effectiveMonth: '2026-12', description: '周期变更原因最少字数' },
  { key: 'cycle_change_max_extend_days', value: 5, effectiveMonth: '2026-12', description: '周期变更最多顺延工作日数' },
  { key: 'evidence_deadline_days', value: 3, effectiveMonth: '2026-12', description: '证据截止：锁定日后第 3 个工作日' },
  { key: 'acceptance_window_days', value: 5, effectiveMonth: '2026-12', description: '验收窗口：证据截止后 5 个工作日' },
  { key: 'settlement_publish_day', value: 5, effectiveMonth: '2026-12', description: '结算发布：次月第 5 个工作日' },
  { key: 'appeal_window_days', value: 3, effectiveMonth: '2026-12', description: '申诉窗口：发布后 3 个工作日' },
  { key: 'overdue_reminder_days', value: { evidence: [3, 1], cycle_change: 2, settlement: 5 }, effectiveMonth: '2026-12', description: '超时提醒天数' },
];

const UPSERT_PARAM_SQL = `
  INSERT INTO rule_param (key, value, effective_month)
  VALUES ($1, $2::jsonb, $3)
  ON CONFLICT (key, effective_month) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = now()
`;

export async function seedParams(q: Queryable): Promise<void> {
  for (const param of PARAM_SEEDS) {
    await q.query(UPSERT_PARAM_SQL, [
      param.key,
      JSON.stringify(param.value),
      param.effectiveMonth,
    ]);
  }
}

// ---------- KPI 角色（TK-35） ----------

interface KpiRoleSeed {
  code: string;
  name: string;
  floorA: number;
  capA: number;
  floorB: number;
  capB: number;
  floorC: number;
  capC: number;
  floorD: number;
  capD: number;
  redeemableTotal: number;
}

/** 默认等级区间（R-KPI-03），三个 KPI 角色共用。 */
const DEFAULT_KPI_BANDS = [
  { grade: 'A+', min: 95, max: 105, label: '优秀' },
  { grade: 'A', min: 85, max: 94.9, label: '优秀' },
  { grade: 'B', min: 75, max: 84.9, label: '合格' },
  { grade: 'C', min: 65, max: 74.9, label: '未达标' },
  { grade: 'D', min: null, max: 64.9, label: '未达标' },
] as const;

const KPI_ROLE_SEEDS: readonly KpiRoleSeed[] = [
  {
    code: 'junior',
    name: '初级工程师',
    floorA: 30,
    capA: 60,
    floorB: 5,
    capB: 15,
    floorC: 4,
    capC: 10,
    floorD: 3,
    capD: 3,
    redeemableTotal: 85,
  },
  {
    code: 'mid',
    name: '中级工程师',
    floorA: 45,
    capA: 70,
    floorB: 5,
    capB: 15,
    floorC: 4,
    capC: 10,
    floorD: 3,
    capD: 3,
    redeemableTotal: 95,
  },
  {
    code: 'senior',
    name: '高级工程师',
    floorA: 60,
    capA: 80,
    floorB: 5,
    capB: 15,
    floorC: 4,
    capC: 10,
    floorD: 3,
    capD: 3,
    redeemableTotal: 105,
  },
];

const UPSERT_KPI_ROLE_SQL = `
  INSERT INTO kpi_role
    (code, floor_a, cap_a, floor_b, cap_b, floor_c, cap_c, floor_d, cap_d,
     redeemable_total, band_json, is_active)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, true)
  ON CONFLICT (code) DO UPDATE SET
    floor_a = EXCLUDED.floor_a,
    cap_a = EXCLUDED.cap_a,
    floor_b = EXCLUDED.floor_b,
    cap_b = EXCLUDED.cap_b,
    floor_c = EXCLUDED.floor_c,
    cap_c = EXCLUDED.cap_c,
    floor_d = EXCLUDED.floor_d,
    cap_d = EXCLUDED.cap_d,
    redeemable_total = EXCLUDED.redeemable_total,
    band_json = EXCLUDED.band_json,
    is_active = true,
    updated_at = now()
`;

export async function seedKpiRoles(q: Queryable): Promise<void> {
  for (const role of KPI_ROLE_SEEDS) {
    await q.query(UPSERT_KPI_ROLE_SQL, [
      role.code,
      role.floorA,
      role.capA,
      role.floorB,
      role.capB,
      role.floorC,
      role.capC,
      role.floorD,
      role.capD,
      role.redeemableTotal,
      JSON.stringify({ name: role.name, bands: DEFAULT_KPI_BANDS }),
    ]);
  }
}

// ---------- DoD 模板（TK-36） ----------

interface DodTemplateSeed {
  workTypeCode: string;
  name: string;
  deliverables: string[];
  criteria: string[];
  evidenceReq: string[];
  isDefault: boolean;
}

const DOD_TEMPLATES: DodTemplateSeed[] = [
  {
    workTypeCode: 'A_L',
    name: '大型研发任务 DoD',
    deliverables: ['需求规格说明书', '总体设计方案', '详细设计文档', '可运行系统', '测试报告', '上线部署记录'],
    criteria: ['需求覆盖率≥95%', '核心功能测试用例通过率 100%', '缺陷遗留数≤2 个且无严重缺陷', '代码评审通过'],
    evidenceReq: ['需求规格说明书链接', '设计文档链接', '测试报告链接', '代码评审记录', '上线截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_M',
    name: '中型研发任务 DoD',
    deliverables: ['需求说明', '设计方案', '可运行系统', '测试报告'],
    criteria: ['需求覆盖率≥90%', '核心功能测试用例通过率 100%', '缺陷遗留数≤3 个且无严重缺陷'],
    evidenceReq: ['需求说明链接', '设计文档链接', '测试报告链接', '演示截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_S',
    name: '小型研发任务 DoD',
    deliverables: ['需求说明', '可运行系统', '自测记录'],
    criteria: ['需求覆盖率≥85%', '核心功能测试用例通过率 100%', '缺陷遗留数≤5 个且无严重缺陷'],
    evidenceReq: ['需求说明链接', '自测记录链接', '演示截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_L',
    name: '研发支持任务 DoD',
    deliverables: ['支持记录', '问题解决报告', '知识沉淀文档'],
    criteria: ['支持工单解决率≥90%', '问题响应时长≤4 小时', '知识沉淀文档字数≥500'],
    evidenceReq: ['支持记录截图', '问题解决报告链接', '知识沉淀文档链接'],
    isDefault: true,
  },
  {
    workTypeCode: 'A_S',
    name: '内部改进任务 DoD',
    deliverables: ['改进方案', '实施记录', '效果评估报告'],
    criteria: ['改进目标达成率≥80%', '效果评估报告字数≥800', '改进前后对比数据完整'],
    evidenceReq: ['改进方案链接', '实施记录截图', '效果评估报告链接'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_TUTORIAL',
    name: '技术文档 DoD',
    deliverables: ['技术文档'],
    criteria: ['文档字数≥2000', '结构完整含目录与示例', '通过文档评审'],
    evidenceReq: ['文档链接', '评审记录截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_SHARE',
    name: '培训分享 DoD',
    deliverables: ['培训课件', '培训签到表', '培训反馈汇总'],
    criteria: ['培训时长≥1 小时', '参训人数≥5 人', '培训反馈平均分≥4 分（满分 5 分）'],
    evidenceReq: ['课件链接', '签到表截图', '反馈汇总截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_TOOL',
    name: '工具开发 DoD',
    deliverables: ['工具源码', '使用说明', '演示记录'],
    criteria: ['工具功能完整可用', '使用说明字数≥500', '至少 1 人实际使用并反馈'],
    evidenceReq: ['源码链接', '使用说明链接', '演示截图或录屏'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_MAINT',
    name: '流程优化 DoD',
    deliverables: ['流程现状分析', '优化方案', '落地执行记录'],
    criteria: ['优化方案包含至少 3 项改进点', '流程效率提升≥10% 或周期缩短≥1 天', '方案已落地执行'],
    evidenceReq: ['现状分析链接', '优化方案链接', '执行记录截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_WIKI',
    name: '知识沉淀 DoD',
    deliverables: ['知识文档'],
    criteria: ['文档字数≥1500', '内容原创且结构清晰', '通过知识库审核'],
    evidenceReq: ['文档链接', '审核通过截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_DEEP',
    name: '专利 DoD',
    deliverables: ['专利交底书', '受理通知书或申请回执'],
    criteria: ['交底书字数≥3000', '已提交专利局并取得受理号'],
    evidenceReq: ['交底书链接', '受理通知书截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_DEEP',
    name: '论文 DoD',
    deliverables: ['论文稿件', '投稿或录用证明'],
    criteria: ['论文字数≥4000', '已投稿或录用'],
    evidenceReq: ['论文链接', '投稿回执或录用通知截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_TUTORIAL',
    name: '标准制定 DoD',
    deliverables: ['标准草案', '评审记录', '发布或立项证明'],
    criteria: ['标准草案字数≥2000', '通过内部评审', '已立项或发布'],
    evidenceReq: ['草案链接', '评审记录截图', '立项或发布证明截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_EXAMPLE',
    name: '开源贡献 DoD',
    deliverables: ['贡献代码或文档', '合并记录'],
    criteria: ['PR 或补丁已被合并', '贡献内容行数≥50 行或文档字数≥500'],
    evidenceReq: ['PR 链接', '合并记录截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_CASE',
    name: '社区互动 DoD',
    deliverables: ['互动记录', '问题解答汇总'],
    criteria: ['有效互动次数≥5 次', '解答问题数≥3 个'],
    evidenceReq: ['互动记录截图', '解答汇总链接'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_DEEP',
    name: '内容创作 DoD',
    deliverables: ['原创内容'],
    criteria: ['内容字数≥1000 或视频时长≥3 分钟', '已公开发布', '阅读量或播放量≥100'],
    evidenceReq: ['内容链接', '发布截图', '数据统计截图'],
    isDefault: true,
  },
  {
    workTypeCode: 'C_MAINT',
    name: '其他任务 DoD',
    deliverables: ['任务成果说明', '完成证明'],
    criteria: ['成果说明字数≥500', '完成证明真实有效'],
    evidenceReq: ['成果说明链接', '完成证明截图'],
    isDefault: true,
  },
];

const UPSERT_DOD_TEMPLATE_SQL = `
  INSERT INTO dod_template (work_type_code, name, deliverables, criteria, evidence_req, is_default)
  VALUES ($1, $2, $3::jsonb, $4::jsonb, $5::jsonb, $6)
  ON CONFLICT (work_type_code, name) DO UPDATE SET
    name = EXCLUDED.name,
    deliverables = EXCLUDED.deliverables,
    criteria = EXCLUDED.criteria,
    evidence_req = EXCLUDED.evidence_req,
    is_default = EXCLUDED.is_default,
    updated_at = now()
`;

export async function seedDodTemplates(q: Queryable): Promise<void> {
  for (const template of DOD_TEMPLATES) {
    await q.query(UPSERT_DOD_TEMPLATE_SQL, [
      template.workTypeCode,
      template.name,
      JSON.stringify(template.deliverables),
      JSON.stringify(template.criteria),
      JSON.stringify(template.evidenceReq),
      template.isDefault,
    ]);
  }
}

// ---------- 通知模板（TK-36） ----------

interface NotificationTemplateSeed {
  event: string;
  titleTpl: string;
  bodyTpl: string;
  channel: 'in_app' | 'wecom';
  enabled: boolean;
}

const NOTIFICATION_TEMPLATES: NotificationTemplateSeed[] = [
  { event: 'plan.confirm_remind', titleTpl: '计划待确认提醒', bodyTpl: '{{month}} 月度计划尚未确认，请于 {{deadline}} 前完成确认。', channel: 'in_app', enabled: true },
  { event: 'plan.lock_timeout', titleTpl: '计划锁定超时', bodyTpl: '{{month}} 月度计划已超过锁定时间，系统已自动锁定，请知悉。', channel: 'in_app', enabled: true },
  { event: 'plan.objection', titleTpl: '计划异议通知', bodyTpl: '{{month}} 月度计划收到异议：{{reason}}，请及时处理。', channel: 'in_app', enabled: true },
  { event: 'task.assigned', titleTpl: '新任务分配', bodyTpl: '您有新任务「{{taskTitle}}」，截止日期 {{dueDate}}，请及时查看。', channel: 'in_app', enabled: true },
  { event: 'task.due_soon', titleTpl: '任务即将到期', bodyTpl: '任务「{{taskTitle}}」将于 {{dueDate}} 到期，请合理安排进度。', channel: 'in_app', enabled: true },
  { event: 'task.overdue', titleTpl: '任务已逾期', bodyTpl: '任务「{{taskTitle}}」已于 {{dueDate}} 逾期，请尽快处理。', channel: 'in_app', enabled: true },
  { event: 'task.blocked', titleTpl: '任务被阻塞', bodyTpl: '任务「{{taskTitle}}」被标记为阻塞，阻塞原因：{{reason}}。', channel: 'in_app', enabled: true },
  { event: 'evidence.deadline_3d', titleTpl: '证据提交截止提醒', bodyTpl: '任务「{{taskTitle}}」的证据提交截止时间为 {{deadline}}，剩余 3 天。', channel: 'in_app', enabled: true },
  { event: 'evidence.deadline_1d', titleTpl: '证据提交紧急提醒', bodyTpl: '任务「{{taskTitle}}」的证据提交截止时间为 {{deadline}}，仅剩 1 天，请尽快提交。', channel: 'in_app', enabled: true },
  { event: 'evidence.submitted', titleTpl: '证据已提交', bodyTpl: '任务「{{taskTitle}}」的证据已提交，等待验收。', channel: 'in_app', enabled: true },
  { event: 'acceptance.pending', titleTpl: '待验收提醒', bodyTpl: '任务「{{taskTitle}}」已提交验收，请及时处理。', channel: 'in_app', enabled: true },
  { event: 'acceptance.passed', titleTpl: '验收通过', bodyTpl: '任务「{{taskTitle}}」验收通过，恭喜！', channel: 'in_app', enabled: true },
  { event: 'acceptance.rejected', titleTpl: '验收驳回', bodyTpl: '任务「{{taskTitle}}」验收被驳回，原因：{{reason}}，请修改后重新提交。', channel: 'in_app', enabled: true },
  { event: 'acceptance.auto_pass', titleTpl: '验收自动通过', bodyTpl: '任务「{{taskTitle}}」超过验收时限，已自动通过验收。', channel: 'in_app', enabled: true },
  { event: 'cycle_change.requested', titleTpl: '周期变更申请', bodyTpl: '任务「{{taskTitle}}」提交了周期变更申请，请审批。', channel: 'in_app', enabled: true },
  { event: 'cycle_change.approved', titleTpl: '周期变更已批准', bodyTpl: '任务「{{taskTitle}}」的周期变更申请已批准。', channel: 'in_app', enabled: true },
  { event: 'cycle_change.rejected', titleTpl: '周期变更被驳回', bodyTpl: '任务「{{taskTitle}}」的周期变更申请被驳回，原因：{{reason}}。', channel: 'in_app', enabled: true },
  { event: 'cycle_change.timeout', titleTpl: '周期变更审批超时', bodyTpl: '任务「{{taskTitle}}」的周期变更申请超过审批时限，已自动处理。', channel: 'in_app', enabled: true },
  { event: 'settlement.published', titleTpl: '结算已发布', bodyTpl: '{{month}} 月度结算已发布，请查看积分明细。', channel: 'in_app', enabled: true },
  { event: 'settlement.overdue', titleTpl: '结算逾期提醒', bodyTpl: '{{month}} 月度结算尚未完成，已逾期，请尽快处理。', channel: 'in_app', enabled: true },
  { event: 'appeal.submitted', titleTpl: '申诉已提交', bodyTpl: '{{month}} 月度结算申诉已提交，请等待处理。', channel: 'in_app', enabled: true },
  { event: 'appeal.resolved', titleTpl: '申诉已处理', bodyTpl: '您的 {{month}} 月度结算申诉已处理，结果：{{result}}。', channel: 'in_app', enabled: true },
  { event: 'support.confirm_remind', titleTpl: '支持确认提醒', bodyTpl: '支持任务「{{taskTitle}}」待确认，请及时处理。', channel: 'in_app', enabled: true },
  { event: 'content.review_remind', titleTpl: '内容审核提醒', bodyTpl: '内容「{{contentTitle}}」待审核，请及时处理。', channel: 'in_app', enabled: true },
  { event: 'content.claim', titleTpl: '内容认领通知', bodyTpl: '内容「{{contentTitle}}」已被 {{userName}} 认领。', channel: 'in_app', enabled: true },
  { event: 'suggestion.daily', titleTpl: '每日建议', bodyTpl: '今日建议：{{suggestion}}', channel: 'in_app', enabled: true },
  { event: 'digest.weekly', titleTpl: '每周摘要', bodyTpl: '本周摘要：{{digest}}', channel: 'in_app', enabled: true },
  { event: 'cd.reminder', titleTpl: '周期变更提醒', bodyTpl: '任务「{{taskTitle}}」存在待处理的周期变更，请关注。', channel: 'in_app', enabled: true },
];

const UPSERT_NOTIFICATION_TEMPLATE_SQL = `
  INSERT INTO notification_template (event, title_tpl, body_tpl, channel, enabled)
  VALUES ($1, $2, $3, $4, $5)
  ON CONFLICT (event) DO UPDATE SET
    title_tpl = EXCLUDED.title_tpl,
    body_tpl = EXCLUDED.body_tpl,
    channel = EXCLUDED.channel,
    enabled = EXCLUDED.enabled,
    updated_at = now()
`;

export async function seedNotificationTemplates(q: Queryable): Promise<void> {
  for (const template of NOTIFICATION_TEMPLATES) {
    await q.query(UPSERT_NOTIFICATION_TEMPLATE_SQL, [
      template.event,
      template.titleTpl,
      template.bodyTpl,
      template.channel,
      template.enabled,
    ]);
  }
}

// ---------- 建议规则（TK-36） ----------

interface SuggestionRuleSeed {
  code: string;
  name: string;
  priority: number;
  scope: 'personal' | 'manager';
  condition: Record<string, unknown>;
  prompt: string;
  actions: string[];
}

/** R-AI-02：手册要求的 11 条预置建议规则。 */
const SUGGESTION_RULE_SEEDS: readonly SuggestionRuleSeed[] = [
  {
    code: 'urgent_p0_p1',
    name: '立即处理 P0/P1',
    priority: 100,
    scope: 'personal',
    condition: { trigger: 'p0p1_overdue_or_at_risk' },
    prompt: '指出当前逾期或有风险的 P0/P1 任务/工单，说明风险与最晚处理时间，并给出下一步动作。',
    actions: ['open_task', 'open_ticket'],
  },
  {
    code: 'confirm_monthly_plan',
    name: '确认本月计划',
    priority: 95,
    scope: 'personal',
    condition: { trigger: 'plan_unconfirmed_or_unlocked' },
    prompt: '提醒确认本月计划，列出未确认的计划条目与截止时间；只引用本人计划。',
    actions: ['go_confirm_plan'],
  },
  {
    code: 'finish_due_a_task',
    name: '完成任务 X',
    priority: 90,
    scope: 'personal',
    condition: { trigger: 'a_task_due_within_days', days: 3 },
    prompt: '找出 3 天内到期或已逾期的 A 类任务，点名任务并给出更新进度或提交证据的动作。',
    actions: ['open_task', 'submit_evidence'],
  },
  {
    code: 'improve_a_completion',
    name: '补 A 完成率',
    priority: 85,
    scope: 'personal',
    condition: { trigger: 'a_completion_rate_below', rate: 0.6 },
    prompt: '说明 A 完成率低于 60% 的差距，列出可优先推进的到期 A 任务及预计补分。',
    actions: ['open_task'],
  },
  {
    code: 'improve_a_share',
    name: '补 A 占比',
    priority: 80,
    scope: 'personal',
    condition: { trigger: 'a_share_below', rate: 0.5 },
    prompt: '说明 A 类占比低于 50%，建议优先承接 A 类工作、减少 B/C 类投入，并给出具体任务。',
    actions: ['open_task'],
  },
  {
    code: 'submit_evidence',
    name: '补证据',
    priority: 80,
    scope: 'personal',
    condition: { trigger: 'evidence_due_within_days', days: 3 },
    prompt: '列出待证据或证据截止 3 天内的任务，提醒按 DoD 提交证据并说明字数要求。',
    actions: ['submit_evidence'],
  },
  {
    code: 'fill_c_minimum',
    name: '补 C',
    priority: 75,
    scope: 'personal',
    condition: { trigger: 'c_points_below', points: 4 },
    prompt: '当前 C 类不足 4 分，建议认领 WIKI/FAQ/教程等 C 类内容，并给出预计补分。',
    actions: ['open_content_pool'],
  },
  {
    code: 'fill_d_minimum',
    name: '补 D',
    priority: 70,
    scope: 'personal',
    condition: { trigger: 'd_points_below', points: 3 },
    prompt: '当前 D 类不足 3 分，建议登记互动或主题分享，并给出预计补分。',
    actions: ['open_d_form'],
  },
  {
    code: 'cross_month_progress_behind',
    name: '跨月进度落后',
    priority: 70,
    scope: 'personal',
    condition: { trigger: 'cross_month_progress_below_plan', gap: 0.1 },
    prompt: '对比跨月任务计划与实际进度，指出落后超过 10% 的任务，给出更新进度或求助的建议。',
    actions: ['open_task', 'request_help'],
  },
  {
    code: 'overload_warning',
    name: '负荷过高',
    priority: 65,
    scope: 'personal',
    condition: { trigger: 'load_above', rate: 1.1 },
    prompt: '负荷超过 110%，说明超载来源与影响，建议与经理沟通或提交周期变更申请。',
    actions: ['open_load', 'request_cycle_change'],
  },
  {
    code: 'fill_b_minimum',
    name: '补 B 最低',
    priority: 60,
    scope: 'personal',
    condition: { trigger: 'b_points_below_with_low_support', points: 5 },
    prompt: '低支持月 B 类不足 5 分，建议承接巡检或 S1 支持，并给出预计补分。',
    actions: ['open_support_center'],
  },
];

const UPSERT_SUGGESTION_RULE_SQL = `
  INSERT INTO suggestion_rule
    (code, name, priority, scope, condition, prompt, output_constraint, enabled, is_preset)
  VALUES
    ($1, $2, $3, $4, $5::jsonb, $6, $7::jsonb, true, true)
  ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name,
    priority = EXCLUDED.priority,
    scope = EXCLUDED.scope,
    condition = EXCLUDED.condition,
    prompt = EXCLUDED.prompt,
    output_constraint = EXCLUDED.output_constraint,
    is_preset = true,
    updated_at = now()
`;

export async function seedSuggestionRules(q: Queryable): Promise<void> {
  for (const rule of SUGGESTION_RULE_SEEDS) {
    await q.query(UPSERT_SUGGESTION_RULE_SQL, [
      rule.code,
      rule.name,
      rule.priority,
      rule.scope,
      JSON.stringify(rule.condition),
      rule.prompt,
      JSON.stringify({
        allowedActions: rule.actions,
        maxItems: 3,
        mustCiteRule: true,
        mustReferenceObject: true,
      }),
    ]);
  }
}
