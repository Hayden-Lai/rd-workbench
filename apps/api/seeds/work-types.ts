/**
 * 工作类型种子数据（requirements §5.1，19 个默认类型）。
 * 仅导出常量数组，不涉及数据库访问。
 */

export interface WorkTypeSeed {
  code: string;
  category: 'A' | 'B' | 'C' | 'D';
  name: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: 'full' | 'sample';
  isSystem: boolean;
  isActive: boolean;
}

export const WORK_TYPE_SEEDS: WorkTypeSeed[] = [
  // A 类：研发任务
  { code: 'A_S', category: 'A', name: '小任务', fixedPoints: 7, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'A_M', category: 'A', name: '中任务', fixedPoints: 13, defaultDays: 2, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'A_L', category: 'A', name: '大任务', fixedPoints: 20, defaultDays: 3.5, acceptMode: 'full', isSystem: true, isActive: true },
  // B 类：客户支持
  { code: 'B_S1', category: 'B', name: 'S1 支持', fixedPoints: 3, defaultDays: 0.5, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'B_S2', category: 'B', name: 'S2 支持', fixedPoints: 7, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'B_S2L', category: 'B', name: 'S2L 支持', fixedPoints: 13, defaultDays: 2, acceptMode: 'full', isSystem: true, isActive: true },
  // C 类：技术内容（12 种）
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
  // D 类：社区
  { code: 'D_COMMUNITY', category: 'D', name: '社区互动', fixedPoints: 3, defaultDays: 0.5, acceptMode: 'sample', isSystem: true, isActive: true },
];
