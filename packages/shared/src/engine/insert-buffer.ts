/**
 * 插单缓冲与 P3 延后建议纯函数模块。
 *
 * 所有函数均为纯函数，不依赖 Nest、不访问数据库、
 * 不读取环境变量、不使用 Date。
 */

/** 参与插单缓冲计算的任务信息。 */
export interface TaskForInsertBuffer {
  id: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  isFixedCommitment: boolean;
  ownerId: string;
  /** 截止日期，格式 YYYY-MM-DD；无截止日期时省略。 */
  dueDate?: string;
}

/** 插单缓冲计算输入。 */
export interface InsertBufferInput {
  /** 溢出人天，正数。 */
  overflowDays: number;
  /** 缓冲上限工作日数，默认 5。 */
  maxBufferDays?: number;
  tasks: TaskForInsertBuffer[];
}

/** P3 延后建议。 */
export interface P3DelaySuggestion {
  taskId: string;
  reason: string;
}

const DEFAULT_MAX_BUFFER_DAYS = 5;

/**
 * 计算建议延后的工作日数 X。
 * 公式：X = min(ceil(overflowDays), maxBufferDays)。
 * 若 overflowDays <= 0 返回 0。
 */
export function computeInsertBuffer(input: InsertBufferInput): number {
  if (input.overflowDays <= 0) {
    return 0;
  }
  const maxBufferDays = input.maxBufferDays ?? DEFAULT_MAX_BUFFER_DAYS;
  return Math.min(Math.ceil(input.overflowDays), maxBufferDays);
}

/**
 * 返回建议延后的 P3 任务列表。
 * 规则：
 * - 仅考虑 priority === 'P3' 的任务；
 * - 排除 isFixedCommitment === true 的任务；
 * - 排除 ownerId === operatorId 的任务；
 * - 按 dueDate 升序排序（无 dueDate 的排最后），取前 X 个。
 */
export function suggestP3Delay(
  input: InsertBufferInput,
  operatorId: string,
): P3DelaySuggestion[] {
  const x = computeInsertBuffer(input);
  if (x === 0) {
    return [];
  }

  const candidates = input.tasks
    .filter(
      (task) =>
        task.priority === 'P3' &&
        !task.isFixedCommitment &&
        task.ownerId !== operatorId,
    )
    .sort((a, b) => {
      if (a.dueDate === undefined && b.dueDate === undefined) {
        return 0;
      }
      if (a.dueDate === undefined) {
        return 1;
      }
      if (b.dueDate === undefined) {
        return -1;
      }
      return a.dueDate.localeCompare(b.dueDate);
    });

  return candidates.slice(0, x).map((task) => ({
    taskId: task.id,
    reason: '插单缓冲溢出，建议延后',
  }));
}
