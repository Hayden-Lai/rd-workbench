import { login, logout, api } from '../helpers/api.mjs';
import { unique } from '../helpers/fixtures.mjs';

const BOSS = process.env.E2E_BOSS_USERNAME ?? 'boss';
const PASSWORD = process.env.E2E_BOSS_PASSWORD ?? '';

export const tests = [
  {
    name: 'monthly loop',
    async fn({ page }) {
      if (!PASSWORD) throw new Error('缺少 E2E_BOSS_PASSWORD');
      await login(BOSS, PASSWORD);
      const suffix = unique('e2e');
      const manager = await api('/users', {
        method: 'POST',
        expect: 201,
        body: {
          username: `mgr_${suffix}`,
          displayName: 'E2E 经理',
          roleCode: 'manager',
          password: `Pw_${suffix}!`,
        },
      });
      const engineer = await api('/users', {
        method: 'POST',
        expect: 201,
        body: {
          username: `eng_${suffix}`,
          displayName: 'E2E 工程师',
          roleCode: 'engineer',
          password: `Pw_${suffix}!`,
        },
      });
      logout();

      await login(manager.username, `Pw_${suffix}!`);
      const period = await api('/periods/current');
      const task = await api('/tasks', {
        method: 'POST',
        expect: 201,
        body: {
          title: `E2E A 任务 ${suffix}`,
          ownerId: engineer.id,
          category: 'A',
          workTypeCode: 'DEV',
          priority: 'P1',
          periodId: period.id,
          startDate: '2026-12-01',
          dueDate: '2026-12-20',
          planDays: 5,
          fixedPoints: 20,
          dod: [{ criterion: '完成实现并提交证据', required: true }],
        },
      });
      logout();

      await login(engineer.username, `Pw_${suffix}!`);
      await api(`/plans/${period.id}/confirm`, { method: 'POST' });
      await api(`/tasks/${task.id}/evidence`, {
        method: 'POST',
        body: {
          description: '已完成实现并自测，证据说明超过五十个字，符合验收要求，包含代码提交与测试结果。',
        },
      });
      logout();

      await login(manager.username, `Pw_${suffix}!`);
      await api(`/acceptance/${task.id}/accept`, {
        method: 'POST',
        body: { comment: '验收通过' },
      });
      await api('/settlement/generate', {
        method: 'POST',
        body: { month: '2026-12' },
      });
      await api('/settlement/publish', {
        method: 'POST',
        body: { month: '2026-12' },
      });
      logout();

      await login(engineer.username, `Pw_${suffix}!`);
      const points = await api('/points?month=2026-12');
      const total = points.items?.reduce(
        (sum, item) => sum + Number(item.total ?? 0),
        0,
      );
      if (total !== 20) throw new Error(`积分总分为 ${total}，期望 20`);
      await page.goto('/my-points');
    },
  },
];
