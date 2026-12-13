import { login, logout, api } from '../helpers/api.mjs';
import { login as browserLogin } from '../helpers/browser.mjs';

export const tests = [
  {
    name: 'monthly loop',
    async fn({ page, accounts, periodId }) {
      const manager = accounts.manager;
      const engineer = accounts.engineer;
      if (!manager?.id || !engineer?.id) throw new Error('缺少 E2E 账号 id');

      await login(manager.username, manager.password);
      const task = await api('/tasks', {
        method: 'POST',
        expect: 201,
        body: {
          title: `E2E A 任务 ${Date.now()}`,
          category: 'A',
          work_type_code: 'A_L',
          priority: 'P1',
          owner_id: engineer.id,
          start_date: '2026-12-01',
          due_date: '2026-12-20',
          plan_days: 5,
          dod: [
            {
              name: '完成实现',
              criteria: '功能可用且有测试',
              evidence: '提交链接与测试结果',
            },
          ],
          is_cross_month: false,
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
      await api(`/tasks/${task.id}/evidence`, {
        method: 'POST',
        body: {
          text: '已完成实现并自测，证据说明超过五十个字，包含代码提交记录、单元测试结果、联调验证过程与验收说明，功能已按 DoD 要求全部完成，等待经理验收确认。',
        },
      });
      logout();

      await login(manager.username, manager.password);
      await api(`/acceptance/${task.id}/accept`, {
        method: 'POST',
        body: {},
      });
      await api('/settlement/draft', {
        method: 'POST',
        expect: 201,
        body: { periodId },
      });
      await api('/settlement/publish', {
        method: 'POST',
        body: { periodId },
      });
      logout();

      await login(engineer.username, engineer.password);
      const summary = await api('/points/summary?month=2026-12');
      if (Number(summary.totalPoints) !== 20) {
        throw new Error(`积分总分为 ${summary.totalPoints}，期望 20`);
      }
      await browserLogin(page, engineer.username, engineer.password);
      await page.goto('/my-points');
      await page.getByText('我的积分', { exact: false }).first().waitFor({
        timeout: 15000,
      });
      logout();
    },
  },
];
