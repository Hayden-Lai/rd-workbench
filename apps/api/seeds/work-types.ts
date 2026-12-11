/**
 * 工作类型种子数据（requirements §5.1）。
 * 仅导出常量数组，不涉及数据库访问。
 */

export interface WorkTypeSeed {
  code: string;
  category: 'A' | 'B' | 'C' | 'D' | 'W4';
  name: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: 'full' | 'sample';
  isSystem: boolean;
  isActive: boolean;
}

export const WORK_TYPE_SEEDS: WorkTypeSeed[] = [
  // A 类：项目与研发
  { code: 'A_L', category: 'A', name: '大型项目', fixedPoints: 20, defaultDays: 5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'A_M', category: 'A', name: '中型项目', fixedPoints: 13, defaultDays: 3, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'A_S', category: 'A', name: '小型项目', fixedPoints: 7, defaultDays: 2, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'A_D', category: 'A', name: '缺陷修复', fixedPoints: 3, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'A_I', category: 'A', name: '改进', fixedPoints: 3, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  // B 类：支持
  { code: 'B_S1', category: 'B', name: '支持单 S1', fixedPoints: 3, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'B_S2', category: 'B', name: '支持单 S2', fixedPoints: 7, defaultDays: 1, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'B_S2L', category: 'B', name: '支持单 S2L', fixedPoints: 13, defaultDays: 2, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'B_PROJ', category: 'B', name: '项目支持', fixedPoints: 20, defaultDays: 5, acceptMode: 'full', isSystem: true, isActive: true },
  // C 类：内容
  { code: 'C_LONG', category: 'C', name: '长文档', fixedPoints: 8, defaultDays: 2, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'C_SHORT', category: 'C', name: '短文档', fixedPoints: 5, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'C_VIDEO', category: 'C', name: '视频', fixedPoints: 5, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  { code: 'C_OTHER', category: 'C', name: '其他内容', fixedPoints: 4, defaultDays: 1, acceptMode: 'sample', isSystem: true, isActive: true },
  // D 类：社区
  { code: 'D_COMMUNITY', category: 'D', name: '社区互动', fixedPoints: 3, defaultDays: 0.5, acceptMode: 'sample', isSystem: true, isActive: true },
  // W4 类：事务
  { code: 'W4_MEETING', category: 'W4', name: '会议', fixedPoints: 0, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'W4_TRAINING', category: 'W4', name: '培训', fixedPoints: 0, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'W4_SUPPORT', category: 'W4', name: '内部支持', fixedPoints: 0, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'W4_RECRUIT', category: 'W4', name: '招聘', fixedPoints: 0, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
  { code: 'W4_OTHER', category: 'W4', name: '其他事务', fixedPoints: 0, defaultDays: 0.5, acceptMode: 'full', isSystem: true, isActive: true },
];
