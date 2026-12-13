import { login } from '../helpers/browser.mjs';

export const tests = [
  {
    name: 'roles',
    async fn({ page, accounts }) {
      const roles = ['engineer', 'group_leader', 'manager', 'boss', 'sales_ops'];
      for (const role of roles) {
        const account = accounts[role];
        if (!account) throw new Error(`缺少 ${role} 账号`);
        await login(page, account.username, account.password);
        const content = await page.content();
        if (content.includes('视角') || content.includes('快速角色')) {
          throw new Error(`${role} 页面存在视角切换控件`);
        }
        await page.waitForTimeout(500);
        const body = (await page.textContent('body')) ?? '';
        if (role === 'sales_ops') {
          if (/我的积分|结算管理/.test(body)) {
            throw new Error('销售侧栏出现积分/结算入口');
          }
          await page.goto('/points');
          await page.waitForLoadState('domcontentloaded');
          await page
            .waitForURL((url) => !url.pathname.startsWith('/points'), {
              timeout: 5000,
            })
            .catch(() => undefined);
          if (!page.url().includes('403') && !page.url().includes('dashboard')) {
            throw new Error(`销售越权访问 /points 未被拦截：${page.url()}`);
          }
        }
        if (role === 'engineer') {
          await page
            .getByText('工作建议', { exact: false })
            .first()
            .waitFor({ timeout: 10000 })
            .catch(() => {
              throw new Error(
                `工程师菜单缺少「工作建议」（当前 ${page.url()}）`,
              );
            });
        }
        if (role === 'boss') {
          await page
            .getByText('设置', { exact: false })
            .first()
            .waitFor({ timeout: 10000 })
            .catch(() => {
              throw new Error(`BOSS 菜单缺少设置（当前 ${page.url()}）`);
            });
        }
        await page.context().clearCookies();
      }
    },
  },
];
