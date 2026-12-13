import { login, logout, api } from '../helpers/api.mjs';

export const tests = [
  {
    name: 'cross month',
    async fn({ accounts }) {
      const manager = accounts.manager;
      const engineer = accounts.group_leader;
      if (!manager?.id || !engineer?.id) throw new Error('缺少 E2E 账号 id');

      await login(manager.username, manager.password);
      const task = await api('/tasks', {
        method: 'POST',
        expect: 201,
        body: {
          title: `E2E 跨月任务 ${Date.now()}`,
          category: 'A',
          work_type_code: 'A_L',
          priority: 'P1',
          owner_id: engineer.id,
          start_date: '2026-12-20',
          due_date: '2027-01-20',
          plan_days: 5,
          dod: [
            {
              name: '完成实现',
              criteria: '功能可用且有测试',
              evidence: '提交链接与测试结果',
            },
          ],
          is_cross_month: true,
          month_allocs: [
            { month: '2026-12', plan_days: 3 },
            { month: '2027-01', plan_days: 2 },
          ],
        },
      });
      logout();

      await login(engineer.username, engineer.password);
      await api('/plans/my/confirm', {
        method: 'POST',
        body: { month: '2026-12' },
      });
      await api(`/tasks/${task.id}/transition`, {
        method: 'POST',
        body: { to: 'todo' },
      });
      await api(`/tasks/${task.id}/transition`, {
        method: 'POST',
        body: { to: 'active' },
      });
      const first = await api('/points/summary?month=2026-12');
      const firstPrepaid = Number(first.realtime?.confirmed ?? 0);
      if (Math.abs(firstPrepaid - 9.6) > 0.001) {
        throw new Error(`第 1 月预分 ${firstPrepaid}，期望 9.6`);
      }
      await api(`/tasks/${task.id}/evidence`, {
        method: 'POST',
        body: {
          text: '跨月任务第一阶段已完成，本阶段证据说明超过五十个字，包含跨月计划、联调记录、测试结果与剩余工作说明，符合 DoD 要求。',
        },
      });
      logout();

      await login(manager.username, manager.password);
      await api(`/acceptance/${task.id}/accept`, {
        method: 'POST',
        body: {},
      });
      logout();

      await login(engineer.username, engineer.password);
      const second = await api('/points/summary?month=2027-01');
      const secondPoints = Number(
        second.realtime?.confirmed ?? second.totalPoints,
      );
      if (Math.abs(secondPoints - 10.4) > 0.001) {
        throw new Error(`第 2 月补足 ${secondPoints}，期望 10.4`);
      }
      const total = firstPrepaid + secondPoints;
      if (Math.abs(total - 20) > 0.001) {
        throw new Error(`两月合计 ${total}，期望 20`);
      }
      logout();
    },
  },
];
