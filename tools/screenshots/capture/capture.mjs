// Usage: node capture.mjs <shots.json> <outDir>
// shots.json: [{ name, path, viewport?: {width,height}, waitFor?: selector,
//                actions?: [{click|fill|press|wait|waitFor|goto|evaluate|waitFunction|mouse|upload+trigger(js|[x,y])|log|pick+trigger}],
//                fullPage?, delay? }]
import { readFileSync, statSync } from 'node:fs';
import { chromium } from 'playwright';

const [, , shotsFile, outDir] = process.argv;
const shots = JSON.parse(readFileSync(shotsFile, 'utf8'));
const base = process.env.BASE_URL;
const MIN_BYTES = 15_000;

const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const context = await browser.newContext({ colorScheme: 'dark', deviceScaleFactor: 1, bypassCSP: true });
const page = await context.newPage();
let failed = 0;
// Strings in shots.json are JS function sources ("() => ..."). Node Playwright evaluates a string
// as an expression, which would only create the function, so wrap it in a call.
const call = (src) => `(${src})()`;

for (const s of shots) {
  try {
    await page.setViewportSize(s.viewport ?? { width: 1440, height: 900 });
    if (s.path) await page.goto(base + s.path, { waitUntil: 'networkidle', timeout: 120_000 });
    for (const a of s.actions ?? []) {
      if (a.goto) await page.goto(base + a.goto, { waitUntil: 'networkidle' });
      if (a.fill) await page.fill(a.fill, a.value);
      if (a.click) await page.click(a.click);
      if (a.press) await page.keyboard.press(a.press);
      if (a.wait) await page.waitForTimeout(a.wait);
      if (a.evaluate) await page.evaluate(call(a.evaluate));
      if (a.waitFunction) await page.waitForFunction(call(a.waitFunction), null, { timeout: a.timeout ?? 120_000 });
      if (a.mouse) await page.mouse.click(a.mouse[0], a.mouse[1]);
      if (a.upload) {
        // Trigger a file chooser with a JS expression and answer it with a file from /files.
        const trigger = Array.isArray(a.trigger) ? page.mouse.click(a.trigger[0], a.trigger[1]) : page.evaluate(call(a.trigger));
        const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 60_000 }), trigger]);
        await chooser.setFiles(`/files/${a.upload}`);
      }
      if (a.pick) {
        // Apps that build a temporary <input type=file> and click() it: capture that input instead of
        // opening the native dialog, then hand it the file directly.
        await page.evaluate(() => {
          const orig = HTMLInputElement.prototype.click;
          window.__picker = null;
          HTMLInputElement.prototype.click = function () {
            if (this.type === 'file') { window.__picker = this; return; }
            return orig.call(this);
          };
        });
        await page.evaluate(call(a.trigger));
        await page.waitForFunction(() => window.__picker, null, { timeout: 30_000 });
        const input = await page.evaluateHandle(() => window.__picker);
        await input.setInputFiles(`/files/${a.pick}`);
      }
      if (a.log) console.log(`log  ${s.name}: ${await page.evaluate(call(a.log))}`);
      if (a.waitFor) await page.waitForSelector(a.waitFor, { timeout: 60_000 });
    }
    if (s.waitFor) await page.waitForSelector(s.waitFor, { timeout: 60_000 });
    await page.waitForTimeout(s.delay ?? 800);
    const file = `${outDir}/${s.name}.png`;
    await page.screenshot({ path: file, fullPage: s.fullPage ?? false });
    const size = statSync(file).size;
    const ok = size >= MIN_BYTES;
    console.log(`${ok ? 'ok  ' : 'TINY'} ${s.name}.png ${size}B ${page.url()}`);
    if (!ok) failed++;
  } catch (e) {
    console.log(`FAIL ${s.name}: ${e.message.split('\n')[0]}`);
    failed++;
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
