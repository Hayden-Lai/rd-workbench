// node tools/od_fullshot.mjs <html> <out.png>  整页长截图（1440 宽）
import { createRequire } from 'node:module';
const req = createRequire('/workspace/projects/rd-ep/package.json');
const { chromium } = req('playwright-core');
const [html, out] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto('file://' + html); await p.waitForTimeout(800);
await p.screenshot({ path: out, fullPage: true });
await b.close();
