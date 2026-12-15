import { describe, expect, it } from 'vitest';
import {
  canDirectPatchDates,
  escapeHtml,
  formatGanttDate,
  ganttEndToDueDate,
  isGanttTaskLocked,
  toGanttTasks,
} from './gantt-mapping';
import type { ProjectGanttTask } from '../../api/projects';

function makeRow(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '任务A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

describe('toGanttTasks', () => {
  it('正常映射：日期完整、前置在列表、进度取字段值', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({
        id: 100,
        title: '实现登录接口',
        owner_name: '张三',
        status: 'active',
        progress: 50,
        start_date: '2025-01-01',
        due_date: '2025-01-15',
      }),
      makeRow({
        id: 101,
        task_no: 'T-002',
        title: '实现鉴权接口',
        owner_name: '李四',
        status: 'todo',
        progress: 0,
        start_date: '2025-01-16',
        due_date: '2025-01-20',
        predecessor_task_id: 100,
        predecessor_lag_days: 2,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(2);
    expect(result.unscheduled).toHaveLength(0);
    expect(result.tasks[0]).toMatchObject({
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    });
    expect(result.tasks[1]).toMatchObject({
      id: '101',
      name: '实现鉴权接口（李四）',
      dependencies: '100',
    });
  });

  it('缺日期任务进 unscheduled', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({ start_date: '' }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(0);
    expect(result.unscheduled).toHaveLength(1);
    expect(result.unscheduled[0]).toMatchObject({
      id: 100,
      task_no: 'T-001',
      title: '任务A',
    });
  });

  it('前置任务不在可排期列表时不写依赖', () => {
    const rows: ProjectGanttTask[] = [
      makeRow(),
      makeRow({
        id: 101,
        predecessor_task_id: 999,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');
    const task = result.tasks.find((item) => item.id === '101');

    expect(task?.dependencies).toBe('');
  });

  it('已验收任务 progress=100、class=gantt-done', () => {
    const result = toGanttTasks(
      [makeRow({ status: 'accepted', progress: 80 })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.progress).toBe(100);
    expect(result.tasks[0]?.custom_class).toBe('gantt-done');
  });

  it('阻塞任务 class=gantt-blocked', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'blocked',
          due_date: '2025-01-03',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-blocked');
  });

  it('逾期任务 class=gantt-overdue', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-09',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-overdue');
  });

  it('end == today 不算逾期', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-10',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-normal');
  });

  it('name 格式为「标题（负责人）」', () => {
    const result = toGanttTasks(
      [makeRow({ title: '任务A', owner_name: '张三' })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.name).toBe('任务A（张三）');
  });
});

describe('escapeHtml', () => {
  it('转义 & < > " \'', () => {
    const input = '<script>alert("x&y")</script>';

    expect(escapeHtml(input)).toBe(
      '&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;',
    );
  });

  it('标题含 <script> 时 popup 输出被转义', () => {
    const result = toGanttTasks(
      [
        makeRow({
          title: '<script>alert(1)</script>',
          owner_name: '张三',
        }),
      ],
      '2025-01-10',
    );
    const task = result.tasks[0];
    if (!task) throw new Error('未映射任务');

    const escaped = escapeHtml(task.name);

    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;');
  });
});

describe('formatGanttDate', () => {
  it('把 Date 转成 YYYY-MM-DD', () => {
    expect(formatGanttDate(new Date('2025-03-01T00:00:00+08:00'))).toBe(
      '2025-03-01',
    );
  });
});

describe('ganttEndToDueDate', () => {
  it('把排他 end 转成包含日 dueDate', () => {
    expect(ganttEndToDueDate(new Date('2025-03-11T00:00:00+08:00'))).toBe(
      '2025-03-10',
    );
  });
});

describe('isGanttTaskLocked', () => {
  it('accepted 返回 true', () => {
    expect(isGanttTaskLocked('accepted')).toBe(true);
  });

  it('cancelled 返回 true', () => {
    expect(isGanttTaskLocked('cancelled')).toBe(true);
  });

  it('active 返回 false', () => {
    expect(isGanttTaskLocked('active')).toBe(false);
  });
});

describe('canDirectPatchDates', () => {
  it('draft 返回 true', () => {
    expect(canDirectPatchDates('draft')).toBe(true);
  });

  it('todo 返回 false', () => {
    expect(canDirectPatchDates('todo')).toBe(false);
  });

  it('active 返回 false', () => {
    expect(canDirectPatchDates('active')).toBe(false);
  });
});
