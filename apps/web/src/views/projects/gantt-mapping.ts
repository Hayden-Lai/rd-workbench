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
