import { createHash } from 'node:crypto';

/**
 * 验收规则纯函数引擎。
 * 不依赖 Nest、不访问数据库，输入输出均为普通对象。
 */

/** 任务类别。 */
export type TaskCategory = 'A' | 'B' | 'C' | 'D' | 'W4';

/** 任务优先级。 */
export type TaskPriority = 'P0' | 'P1' | 'P2' | 'P3';

/** 工作类型代码。 */
export type WorkTypeCode = string;

/** 验收模式。 */
export type AcceptanceMode = 'full' | 'sample';

/** 验收结果。 */
export type AcceptanceResult = 'pass' | 'fail' | 'auto_pass';

/** 验收任务输入模型。 */
export interface AcceptanceTask {
  id: string;
  ownerId: string;
  reviewerId: string;
  category: TaskCategory;
  priority: TaskPriority;
  workTypeCode: WorkTypeCode;
  evidenceText: string;
  isSampled: boolean;
}

/** 批量验收结果。 */
export interface BatchAcceptanceResult {
  acceptedIds: string[];
  excludedIds: string[];
  excludedCount: number;
}

/** 验收人映射输入。 */
export interface ReviewerMappingInput {
  reviewerRole: 'engineer' | 'group_leader' | 'manager' | 'boss';
  taskOwnerRole: 'engineer' | 'group_leader' | 'manager' | 'boss';
  /** BOSS 审经理时可指定的验收人 id。 */
  designatedUserId?: string;
}

/** 验收人映射结果。 */
export interface ReviewerMappingResult {
  reviewerRole: 'group_leader' | 'manager' | 'boss' | 'designated';
  designatedUserId?: string;
}

/**
 * 批量验收：自动排除负责人等于审核人的任务。
 * 返回可验收任务 id、被排除任务 id 与排除数量。
 */
export function batchAccept(
  tasks: AcceptanceTask[],
  reviewerId: string,
): BatchAcceptanceResult {
  const acceptedIds: string[] = [];
  const excludedIds: string[] = [];

  for (const task of tasks) {
    if (task.ownerId === reviewerId) {
      excludedIds.push(task.id);
    } else {
      acceptedIds.push(task.id);
    }
  }

  return {
    acceptedIds,
    excludedIds,
    excludedCount: excludedIds.length,
  };
}

/**
 * 校验证据说明长度（按字符数，含中文）。
 * 达到最小长度返回 true，否则返回 false。
 */
export function validateEvidenceLength(text: string, minLength = 50): boolean {
  return text.length >= minLength;
}

/**
 * 确定性抽检决定。
 * 使用 SHA-256 前 8 位十六进制转数字取模，同一 taskId 与 seed 结果稳定。
 */
export function decideSampling(taskId: string, seed: string, sampleRate = 0.2): boolean {
  const hash = createHash('sha256').update(`${seed}:${taskId}`).digest('hex');
  const bucket = Number.parseInt(hash.slice(0, 8), 16);
  const threshold = Math.floor(sampleRate * 0xffffffff);
  return bucket < threshold;
}

/**
 * 未抽中任务到验收截止时间返回 auto_pass，否则返回 fail。
 */
export function autoPassDue(
  task: AcceptanceTask,
  now: Date,
  dueDate: Date,
): AcceptanceResult {
  if (!task.isSampled && now.getTime() >= dueDate.getTime()) {
    return 'auto_pass';
  }
  return 'fail';
}

/**
 * 验收人映射规则：
 * - 组长审工程师 → 经理
 * - 经理审组长 → BOSS
 * - BOSS 审经理 → 经理或指定人（传入 designatedUserId 时返回指定人）
 * - 组长审经理 → 抛出异常
 */
export function mapReviewer(input: ReviewerMappingInput): ReviewerMappingResult {
  const { reviewerRole, taskOwnerRole, designatedUserId } = input;

  if (reviewerRole === 'group_leader' && taskOwnerRole === 'manager') {
    throw new Error('组长不能审核经理');
  }

  if (reviewerRole === 'group_leader') {
    return { reviewerRole: 'manager' };
  }

  if (reviewerRole === 'manager') {
    return { reviewerRole: 'boss' };
  }

  if (reviewerRole === 'boss' && taskOwnerRole === 'manager') {
    if (designatedUserId) {
      return { reviewerRole: 'designated', designatedUserId };
    }
    return { reviewerRole: 'manager' };
  }

  return { reviewerRole: 'manager' };
}

/**
 * 验收模式判定：
 * - A_L、B_S2L、C 长文档、P0/P1 优先级为 full
 * - 其余为 sample
 *
 * C 长文档判定：类别为 C 且工作类型代码包含 'LONG'（如 C_LONG）。
 */
export function determineAcceptanceMode(task: AcceptanceTask): AcceptanceMode {
  if (task.priority === 'P0' || task.priority === 'P1') {
    return 'full';
  }

  if (task.workTypeCode === 'A_L' || task.workTypeCode === 'B_S2L') {
    return 'full';
  }

  if (task.category === 'C' && task.workTypeCode.includes('LONG')) {
    return 'full';
  }

  return 'sample';
}
