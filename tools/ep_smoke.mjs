import { createRequire } from 'node:module';
const req = createRequire('/workspace/projects/rd-ep/package.json');
const { chromium } = req('playwright-core');
const BASE = 'http://127.0.0.1:5191';
const paths = ['/dashboard','/my-work','/team-plan','/support','/content-demand','/suggestions','/notifications','/acceptance','/settlement','/my-points','/settings/users','/profile'];
const users = ['demo_boss','hw_manager','hw_leader1','hw_eng5','hw_sales'];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
for (const u of users) {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0,80)));
  await p.goto(BASE + '/login'); await p.waitForSelector('[data-testid="username"]');
  await p.locator('[data-testid="username"] input, input[data-testid="username"]').first().fill(u);
  await p.locator('[data-testid="password"] input, input[data-testid="password"]').first().fill('Demo@123');
  await p.locator('[data-testid="submit"]').first().click();
  for (let i = 0; i < 60 && p.url().includes('/login'); i++) await p.waitForTimeout(250);
  const out = [];
  for (const path of paths) {
    await p.goto(BASE + path); await p.waitForTimeout(1500);
    const t = await p.locator('body').innerText();
    const bad = p.url().includes('/error/403') || t.includes('抱歉，你无权访问');
    out.push(path + (bad ? '=403' : '=ok'));
  }
  console.log(u, out.join(' '), 'jserr', errs.length, errs.slice(0,2).join('|'));
  await p.context().close();
}
await b.close();
