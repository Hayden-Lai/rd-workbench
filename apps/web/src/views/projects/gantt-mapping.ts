import type { ProjectGanttTask } from '../../api/projects';

export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class: string;
}

export interface UnscheduledTask {
  id: number;
  task_no: string;
  title: string;
}

export interface GanttMappingResult {
  tasks: GanttTask[];
  unscheduled: UnscheduledTask[];
}

function hasDate(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function taskProgress(task: ProjectGanttTask): number {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 100;
  }
  return Number(task.progress) || 0;
}

function taskClass(task: ProjectGanttTask, today: string): string {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 'gantt-done';
  }
  if (task.status === 'blocked') {
    return 'gantt-blocked';
  }
  if (task.due_date < today) {
    return 'gantt-overdue';
  }
  return 'gantt-normal';
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toGanttTasks(
  rows: ProjectGanttTask[],
  today: string,
): GanttMappingResult {
  const scheduledRows = rows.filter(
    (row) => hasDate(row.start_date) && hasDate(row.due_date),
  );
  const scheduledIds = new Set(scheduledRows.map((row) => row.id));

  const tasks: GanttTask[] = scheduledRows.map((row) => ({
    id: String(row.id),
    name: `${row.title}（${row.owner_name}）`,
    start: row.start_date,
    end: row.due_date,
    progress: taskProgress(row),
    dependencies:
      row.predecessor_task_id !== null &&
      scheduledIds.has(row.predecessor_task_id)
        ? String(row.predecessor_task_id)
        : '',
    custom_class: taskClass(row, today),
  }));

  const unscheduled: UnscheduledTask[] = rows
    .filter((row) => !hasDate(row.start_date) || !hasDate(row.due_date))
    .map((row) => ({
      id: row.id,
      task_no: row.task_no,
      title: row.title,
    }));

  return { tasks, unscheduled };
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function pickDateTimePart(
  parts: Intl.DateTimeFormatPart[],
  type: string,
): string {
  return parts.find((part) => part.type === type)?.value ?? '';
}

/** 把 Date 转成 YYYY-MM-DD（按 Asia/Shanghai 展示）。 */
export function formatGanttDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  return `${pickDateTimePart(parts, 'year')}-${pickDateTimePart(parts, 'month')}-${pickDateTimePart(parts, 'day')}`;
}

/** 把 frappe-gantt 的排他 end 转成包含日 dueDate。 */
export function ganttEndToDueDate(end: Date): string {
  return formatGanttDate(new Date(end.getTime() - MILLISECONDS_PER_DAY));
}

/** 判断任务条是否锁定（已验收/已取消）。 */
export function isGanttTaskLocked(status: string): boolean {
  return status === 'accepted' || status === 'cancelled';
}

/** 判断任务是否可直接 PATCH 日期（仅 draft）。 */
export function canDirectPatchDates(status: string): boolean {
  return status === 'draft';
}
