/**
 * Miva visual + functional smoke test (web).
 * 1. Serves dist/ (run `npm run export:web` first).
 * 2. Renders Home at 360/390/430 px and every state at 390 px.
 * 3. Fails on horizontal overflow, elements outside the viewport, console errors,
 *    or broken navigation. Screenshots go to visual-output/.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', 'dist');
const out = path.join(__dirname, '..', 'visual-output');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

const scale = Number(process.env.SCALE || 1);
const failures = [];
const fail = (m) => { failures.push(m); console.log('  FAIL', m); };

async function audit(page, label) {
  const r = await page.evaluate(() => {
    const vw = window.innerWidth;
    const overflowX = document.documentElement.scrollWidth > vw;
    const outside = [];
    for (const el of document.querySelectorAll('div,span,img')) {
      const b = el.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) continue;
      if (b.left < -0.5 || b.right > vw + 0.5) outside.push(`${el.tagName} "${(el.textContent || '').slice(0, 30)}" ${Math.round(b.left)}..${Math.round(b.right)}`);
    }
    // text clipped by its own box (single-line ellipsis or overflow)
    const clipped = [];
    for (const el of document.querySelectorAll('div[dir="auto"]')) {
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis') clipped.push((el.textContent || '').slice(0, 40));
    }
    // money must never be truncated, not even with an ellipsis
    for (const el of document.querySelectorAll('div[dir="auto"]')) {
      if (/[$€£₺]/.test(el.textContent || '') && el.scrollWidth > el.clientWidth + 1) clipped.push('money: ' + (el.textContent || '').slice(0, 40));
    }
    return { overflowX, outside: outside.slice(0, 5), clipped: clipped.slice(0, 5) };
  });
  if (r.overflowX) fail(`${label}: horizontal overflow`);
  r.outside.forEach((o) => fail(`${label}: outside viewport ${o}`));
  r.clipped.forEach((c) => fail(`${label}: clipped text "${c}"`));
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const errors = [];

  async function shot(width, state, height = 844) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(`${width}/${state}: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`${width}/${state}: ${e.message}`));
    await page.goto(`${base}/${state === 'normal' ? '' : `?state=${state}`}`);
    await page.waitForSelector(state === 'loading' ? 'text=Good' : state === 'error' ? 'text=Try again' : 'text=Recent Transactions');
    await page.waitForTimeout(400);
    const name = `home-${state}-${width}${height !== 844 ? `x${height}` : ''}.png`;
    await page.screenshot({ path: path.join(out, name) });
    await audit(page, name);
    console.log('  ok', name);
    return { ctx, page };
  }

  console.log('Widths');
  for (const w of [360, 390, 430]) await (await shot(w, 'normal')).ctx.close();
  console.log('Full content (tall viewport)');
  for (const w of [360, 390, 430]) await (await shot(w, 'normal', 1000)).ctx.close();
  console.log('States');
  for (const s of ['loading', 'empty', 'error', 'stress']) await (await shot(390, s, 1000)).ctx.close();
  await (await shot(360, 'stress', 1000)).ctx.close();

  console.log('Text scaling (page zoom 130%)');
  {
    const { ctx, page } = await shot(390, 'normal', 1000);
    await page.addStyleTag({ content: 'html{zoom:1.3}' });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(out, 'home-zoom130-390.png') });
    await audit(page, 'home-zoom130-390.png');
    await ctx.close();
  }

  console.log('Functional');
  {
    const { ctx, page } = await shot(390, 'normal');
    const a11y = await page.evaluate(() => [...document.querySelectorAll('[role="button"],[role="tab"]')].filter((e) => !e.getAttribute('aria-label')).length);
    if (a11y) fail(`${a11y} buttons/tabs without accessible label`);
    const checks = [
      ['[aria-label="Add Expense"]', 'Add Expense'],
      ['[aria-label="Add Income"]', 'Add Income'],
      ['[aria-label="Budgets"]', 'Budgets'],
      ['[aria-label="Goals"]', 'Goals'],
      ['[aria-label="Notifications"]', 'Notifications'],
      ['[aria-label^="See All"]', 'Transactions'],
      ['[aria-label^="Coffee Shop"]', 'Transaction'],
      ['[aria-label^="Daily limit"]', 'Daily Limit'],
    ];
    for (const [sel, title] of checks) {
      await page.locator(sel).first().click();
      const okTitle = await page.getByRole('heading', { name: title, exact: true }).waitFor({ timeout: 3000 }).then(() => true, () => false);
      if (!okTitle) fail(`tap ${sel} did not open "${title}"`);
      await page.locator('[aria-label="Back"]').last().click();
      const back = await page.getByText('Recent Transactions').waitFor({ timeout: 3000 }).then(() => true, () => false);
      if (!back) fail(`back from "${title}" did not return Home`);
      else console.log('  ok nav', title);
    }
    for (const [tab, title] of [['Stats', 'Statistics'], ['Savings', 'Savings'], ['Profile', 'Profile'], ['Home', null]]) {
      await page.getByRole('tab', { name: tab }).click();
      const ok = title
        ? await page.getByRole('heading', { name: title, exact: true }).last().waitFor({ timeout: 3000 }).then(() => true, () => false)
        : await page.getByText('Recent Transactions').waitFor({ timeout: 3000 }).then(() => true, () => false);
      if (!ok) fail(`tab ${tab} did not show ${title || 'Home'}`);
      else console.log('  ok tab', tab);
    }
    {
      const p2 = await ctx.newPage();
      await p2.goto(`${base}/?state=error`);
      await p2.getByRole('button', { name: 'Try again' }).click();
      const stillErr = await p2.getByRole('button', { name: 'Try again' }).waitFor({ timeout: 2000 }).then(() => true, () => false);
      if (!stillErr) fail('retry in error demo should re-run and show error again');
      else console.log('  ok retry');
    }
    await ctx.close();
  }

  await browser.close();
  server.close();
  if (errors.length) errors.slice(0, 10).forEach((e) => fail(`console: ${e}`));
  console.log(failures.length ? `\n${failures.length} problem(s)` : '\nAll checks passed');
  process.exit(failures.length ? 1 : 0);
})();
