import { describe, expect, it, vi } from 'vitest';

vi.mock('../../api/client', () => ({
  get: vi.fn(),
}));

import { get } from '../../api/client';
import { getDashboard } from '../../api/dashboard';
import { getMyPoints } from '../../api/points';

const mockedGet = vi.mocked(get);

describe('dashboard api', () => {
  it('请求后端实际工作台与积分路径', async () => {
    mockedGet.mockImplementation(async (path: string) => {
      if (path === '/dashboard/metrics') {
        return { role: 'engineer', cards: { monthTasks: 1 } };
      }
      if (path === '/dashboard/tasks') {
        return {
          items: [
            {
              id: 1,
              task_no: 'T-1',
              title: '任务',
              status: 'active',
              priority: 'P1',
              due_date: '2026-12-20',
              owner_name: '张三',
            },
          ],
          page: 1,
          pageSize: 8,
          total: 1,
        };
      }
      if (path === '/points/summary') {
        return {
          aPoints: 1,
          bPoints: 2,
          cPoints: 3,
          dPoints: 4,
          totalPoints: 10,
          aCompletionRate: 100,
          aShare: 10,
          feedback: 'normal',
          realtime: {
            settled: 0,
            confirmed: 5,
            pending: 5,
            estimatedMax: 0,
          },
        };
      }
      throw new Error(`unexpected path ${path}`);
    });

    const dashboard = await getDashboard('2026-12');
    expect(dashboard.metrics[0]).toMatchObject({ key: 'monthTasks', value: 1 });
    expect(dashboard.tasks[0]).toMatchObject({ taskNo: 'T-1', ownerName: '张三' });

    const points = await getMyPoints('2026-12');
    expect(points).toMatchObject({ total: 10, a: 1 });
    expect(points.realtime.estimatedTotal).toBe(10);

    const paths = mockedGet.mock.calls.map((call) => call[0]);
    expect(paths).toContain('/dashboard/metrics');
    expect(paths).toContain('/dashboard/tasks');
    expect(paths).toContain('/points/summary');
  });
});
