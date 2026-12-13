import { login, logout, api } from '../helpers/api.mjs';
import { unique } from '../helpers/fixtures.mjs';

const BOSS = process.env.E2E_BOSS_USERNAME ?? 'boss';
const PASSWORD = process.env.E2E_BOSS_PASSWORD ?? '';

export const tests = [
  {
    name: 'cross month',
    async fn() {
      if (!PASSWORD) throw new Error('缺少 E2E_BOSS_PASSWORD');
      await login(BOSS, PASSWORD);
      const suffix = unique('cross');
      const engineer = await api('/users', {
        method: 'POST',
        expect: 201,
        body: {
          username: `cm_${suffix}`,
          displayName: 'E2E 跨月工程师',
          roleCode: 'engineer',
          password: `Pw_${suffix}!`,
        },
      });
      const task = await api('/tasks', {
        method: 'POST',
        expect: 201,
        body: {
          title: `E2E 跨月任务 ${suffix}`,
          ownerId: engineer.id,
          category: 'A',
          workTypeCode: 'DEV',
          priority: 'P1',
          planDays: 5,
          fixedPoints: 20,
          crossMonth: true,
          monthAllocs: [
            { month: '2026-12', planDays: 3 },
            { month: '2027-01', planDays: 2 },
          ],
          dod: [{ criterion: '完成实现并提交证据', required: true }],
        },
      });
      const first = await api(`/points/cross-month?taskId=${task.id}&month=2026-12`);
      if (first.prepaidPoints !== 9.6) {
        throw new Error(`第 1 月预分 ${first.prepaidPoints}，期望 9.6`);
      }
      const total = first.prepaidPoints + first.remainingPoints;
      if (Math.abs(total - 20) > 0.001) {
        throw new Error(`两月合计 ${total}，期望 20`);
      }
      logout();
    },
  },
];
