import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

export function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.E2E_CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  const found = candidates.find((path) => existsSync(path));
  if (!found) {
    throw new Error('未找到本机 Chrome，请设置 CHROME_PATH');
  }
  return found;
}

export async function launchBrowser({ headed = false } = {}) {
  return chromium.launch({
    executablePath: findChrome(),
    headless: !headed,
    args: ['--no-sandbox'],
  });
}

export async function newPage(browser, baseUrl) {
  const context = await browser.newContext({ baseURL: baseUrl });
  const page = await context.newPage();
  return { context, page };
}

export async function login(page, username, password) {
  await page.goto('/login');
  await page.getByLabel('用户名').fill(username);
  await page.getByLabel('密码').fill(password);
  await page.getByRole('button', { name: '登录' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), {
    timeout: 20000,
  });
}
