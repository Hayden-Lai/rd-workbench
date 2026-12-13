import { login, logout } from '../helpers/api.mjs';

const PASSWORD = process.env.E2E_ROLE_PASSWORD ?? '';
const ROLES = [
  { role: 'engineer', forbidden: '/settlement' },
  { role: 'group_leader', forbidden: '/roles' },
  { role: 'manager', forbidden: '/roles' },
  { role: 'boss', forbidden: null },
  { role: 'sales_ops', forbidden: '/points' },
];

export const tests = [
  {
    name: 'roles',
    async fn({ page }) {
      if (!PASSWORD) throw new Error('缺少 E2E_ROLE_PASSWORD');
      for (const { role, forbidden } of ROLES) {
        await login(role, PASSWORD);
        const content = await page.content();
        if (content.includes('视角') || content.includes('快速角色')) {
          throw new Error(`${role} 页面存在视角切换控件`);
        }
        if (forbidden) {
          await page.goto(forbidden);
          await page.waitForLoadState('domcontentloaded');
          if (!page.url().includes('403') && !page.url().includes('forbidden')) {
            throw new Error(`${role} 越权访问 ${forbidden} 未被拦截：${page.url()}`);
          }
        }
        if (role === 'sales_ops') {
          await page.goto('/dashboard');
          const text = await page.textContent('body');
          if (/积分|验收|结算/.test(text ?? '')) {
            throw new Error('销售工作台出现分数/验收/结算字段');
          }
        }
        logout();
      }
    },
  },
];
