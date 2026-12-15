// T-9 截图：node tools/ep_shots.mjs <批次名> <路径1,路径2,...> [角色用户名,...]；服务：vite 5191 → API 3210
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const req = createRequire('/workspace/projects/rd-ep/package.json');
const { chromium } = req('playwright-core');
const BASE = process.env.SHOT_BASE || 'http://127.0.0.1:5191';
const [batch, pathsArg, usersArg] = process.argv.slice(2);
const paths = (pathsArg || '/').split(',');
const users = (usersArg || 'demo_boss,hw_manager,hw_leader1,hw_eng5,hw_sales').split(',');
const OUT = '/workspace/projects/rd-ui/shots-ep/' + batch;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
for (const u of users) {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)); });
  page.on('dialog', d => { errs.push('NATIVE ' + d.type()); d.dismiss(); });
  await page.goto(BASE + '/login'); await page.waitForSelector('[data-testid="username"]'); if (process.env.SHOT_LOGIN) await page.screenshot({ path: OUT + '/login.png' });
  await page.locator('[data-testid="username"] input, input[data-testid="username"]').first().fill(u); await page.locator('[data-testid="password"] input, input[data-testid="password"]').first().fill('Demo@123');
  await page.locator('[data-testid="submit"]').first().click();
  for (let i = 0; i < 60 && page.url().includes('/login'); i++) await page.waitForTimeout(250);
  for (const p of paths) {
    await page.goto(BASE + p); await page.waitForTimeout(1800);
    const name = u + p.replace(/[^a-zA-Z0-9]+/g, '_');
    await page.screenshot({ path: OUT + '/' + name + '.png', fullPage: true });
  }
  console.log(u, 'errors', errs.length, errs.slice(0, 3));
  await page.context().close();
}
await browser.close();
