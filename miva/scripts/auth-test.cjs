/**
 * Accounts and cloud backup on web, against a fake Supabase (Playwright answers every request to MOCK).
 * Build first: npm run export:web:auth (same app, built with mock Supabase keys into dist-auth/).
 * Run: npm run test:auth. No real server, account or network is used.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const MOCK = 'https://mock-miva.supabase.co';
const root = path.join(__dirname, '..', 'dist-auth');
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

const failures = [];
const fail = (m) => { failures.push(m); console.log('  FAIL', m); };
const ok = (m) => console.log('  ok', m);
const errors = [];

// ---- fake Supabase: one user store and one miva_data table shared by every page of a run ----
const db = { users: {}, rows: {}, clock: Date.parse('2026-12-18T10:00:00Z') };
const now = () => new Date((db.clock += 1000)).toISOString();
function userJson(u) {
  return { id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: { full_name: u.name }, identities: [{ id: u.id, provider: 'email' }], created_at: '2026-12-18T09:00:00Z', email_confirmed_at: '2026-12-18T09:00:00Z' };
}
function session(u) {
  return { access_token: `token-${u.id}`, token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: `refresh-${u.id}`, user: userJson(u) };
}
const userByToken = (req) => {
  const t = (req.headers()['authorization'] || '').replace('Bearer ', '');
  return Object.values(db.users).find((u) => `token-${u.id}` === t);
};

async function mock(route) {
  const req = route.request();
  const url = new URL(req.url());
  const json = (status, body, headers = {}) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...headers }, body: body === undefined ? '' : JSON.stringify(body) });
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
  const body = req.postData() ? JSON.parse(req.postData()) : {};
  const p = url.pathname;
  if (p === '/auth/v1/settings') return json(200, { external: { google: true, apple: true, email: true } });
  if (p === '/auth/v1/signup') {
    if (db.users[body.email]) return json(200, { ...userJson(db.users[body.email]), identities: [] });
    const u = (db.users[body.email] = { id: `u-${Object.keys(db.users).length + 1}`, email: body.email, password: body.password, name: body.data?.full_name });
    return json(200, session(u));
  }
  if (p === '/auth/v1/token') {
    const u = db.users[body.email];
    if (!u || u.password !== body.password) return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return json(200, session(u));
  }
  if (p === '/auth/v1/user') { const u = userByToken(req); return u ? json(200, userJson(u)) : json(401, { msg: 'no' }); }
  if (p === '/auth/v1/logout') return json(204);
  if (p === '/auth/v1/recover') return json(200, {});
  if (p === '/rest/v1/miva_data') {
    const u = userByToken(req);
    if (!u) return json(401, { message: 'JWT' });
    const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    if (req.method() === 'GET') {
      const row = db.rows[u.id];
      if (single) return row ? json(200, row) : json(406, { code: 'PGRST116', message: 'no rows' });
      return json(200, row ? [row] : []);
    }
    if (req.method() === 'POST') {
      if (body.user_id !== u.id) return json(403, { message: 'row level security' });
      db.rows[u.id] = { user_id: u.id, data: body.data, updated_at: now() };
      return json(201, single ? { updated_at: db.rows[u.id].updated_at } : [{ updated_at: db.rows[u.id].updated_at }]);
    }
  }
  if (p === '/rest/v1/rpc/delete_my_account') {
    const u = userByToken(req);
    if (!u) return json(401, { message: 'JWT' });
    delete db.rows[u.id];
    delete db.users[u.email];
    return json(204);
  }
  fail(`unexpected request ${req.method()} ${p}`);
  return json(404, { message: 'not mocked' });
}

async function audit(page, label) {
  const r = await page.evaluate(() => {
    const vw = window.innerWidth;
    const outside = [];
    for (const el of document.querySelectorAll('div,span,img,input')) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || getComputedStyle(el).visibility === 'hidden') continue;
      if (b.left < -0.5 || b.right > vw + 0.5) outside.push(`${el.tagName} "${(el.textContent || '').slice(0, 30)}"`);
    }
    const clipped = [];
    for (const el of document.querySelectorAll('div[dir="auto"]')) if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis') clipped.push((el.textContent || '').slice(0, 40));
    const unlabeled = [...document.querySelectorAll('[role="button"],[role="switch"],input')].filter((e) => e.getBoundingClientRect().width > 0 && !e.getAttribute('aria-label') && !e.getAttribute('placeholder')).length;
    return { outside: outside.slice(0, 5), clipped: clipped.slice(0, 5), unlabeled };
  });
  r.outside.forEach((o) => fail(`${label}: outside viewport ${o}`));
  r.clipped.forEach((c) => fail(`${label}: clipped text "${c}"`));
  if (r.unlabeled) fail(`${label}: ${r.unlabeled} controls without accessible label`);
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  async function open(url, { width = 390, height = 844, locale = 'en-US', ctx } = {}) {
    const c = ctx || (await browser.newContext({ viewport: { width, height }, locale }));
    if (!ctx) {
      await c.addInitScript(() => { window.__mivaNoTapGuard = true; });
      await c.route(`${MOCK}/**`, mock);
    }
    const page = await c.newPage();
    page.on('pageerror', (e) => errors.push(`${url}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(`${url}: ${m.text()}`));
    await page.goto(base + url);
    return { ctx: c, page };
  }
  const visible = (page, text, timeout = 5000) => page.getByText(text, { exact: true }).locator('visible=true').first().waitFor({ timeout }).then(() => true, () => false);
  const button = (page, name) => page.getByRole('button', { name, exact: true }).locator('visible=true').last();
  const field = (page, name) => page.getByLabel(name, { exact: true }).locator('visible=true').last();
  async function snap(page, name) {
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, name) });
    await audit(page, name);
    ok(name);
  }

  console.log('Welcome with accounts');
  for (const w of [360, 390, 430]) {
    const { ctx, page } = await open('/', { width: w, height: w === 360 ? 740 : 844 });
    for (const t of ['Create Account', 'Sign In', 'Continue without an account']) if (!(await visible(page, t))) fail(`welcome@${w}: "${t}" missing`);
    for (const l of ['Continue with Apple', 'Continue with Google', 'Continue with Email']) if (!(await page.getByRole('button', { name: l }).count())) fail(`welcome@${w}: ${l} circle missing`);
    await snap(page, `auth-welcome-${w}.png`);
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/?lang=tr', { locale: 'tr-TR' });
    if (!(await visible(page, 'Hesap Oluştur')) || !(await visible(page, 'Hesapsız devam et'))) fail('TR welcome buttons');
    await snap(page, 'auth-welcome-tr.png');
    await button(page, 'Hesap Oluştur').click();
    if (!(await visible(page, 'Hesabını oluştur'))) fail('TR sign-up title');
    await snap(page, 'auth-signup-tr.png');
    await ctx.close();
  }

  console.log('Sign up during onboarding');
  let main;
  {
    main = await open('/');
    const { page } = main;
    await button(page, 'Create Account').click();
    if (!(await visible(page, 'Create your account'))) fail('sign-up screen');
    await snap(page, 'auth-signup.png');
    await button(page, 'Create Account').click();
    if (!(await visible(page, 'Enter a valid email.'))) fail('empty email accepted');
    await field(page, 'Email').fill('ayse@example.com');
    await field(page, 'Password').fill('short');
    await button(page, 'Create Account').click();
    if (!(await visible(page, 'Use at least 8 characters.'))) fail('short password accepted');
    await field(page, 'Your name').fill('Ayşe');
    await field(page, 'Password').fill('goodpass123');
    await button(page, 'Create Account').click();
    if (!(await visible(page, 'Track every expense'))) fail('after sign-up: onboarding did not continue');
    else ok('sign-up → onboarding continues (no cloud backup yet)');
    await button(page, 'Skip').click();
    if ((await field(page, 'Your name').inputValue().catch(() => '')) !== 'Ayşe' && (await page.getByLabel('Your name').first().inputValue().catch(() => '')) !== 'Ayşe') fail('name not filled from the account');
    else ok('name filled in from the account');
    await button(page, 'Continue').click();
    await page.getByLabel('Set a monthly budget').fill('2000');
    await page.waitForTimeout(600);
    await button(page, 'Continue').click();
    await button(page, 'Start Using Miva').click();
    if (!(await visible(page, 'Recent Transactions'))) fail('home after onboarding');
    else ok('onboarding finished');
  }

  console.log('Account screen and cloud backup');
  {
    const page = (await open('/settings/account?plus=free', { ctx: main.ctx })).page;
    for (const t of ['ayse@example.com', 'Sign Out', 'Delete Account']) if (!(await visible(page, t))) fail(`account: "${t}" missing`);
    await snap(page, 'auth-account.png');
    await page.goto(base + '/settings/data?plus=free');
    if (!(await visible(page, 'Keep a copy in the cloud and use it on all your phones. Miva Plus'))) fail('free plan: cloud row should point to Plus');
    else ok('free plan: cloud backup asks for Miva Plus');
    await page.goto(base + '/settings/data?plus=yearly');
    if (!(await visible(page, 'Sync this phone'))) fail('Plus: sync switch missing');
    await page.waitForTimeout(4000);
    const row = Object.values(db.rows)[0];
    if (!row || row.data.userName !== 'Ayşe') fail('Plus: data not uploaded');
    else ok('Plus: data uploaded to the cloud');
    if (!(await page.getByText(/^Synced /).locator('visible=true').count())) fail('Plus: synced status missing');
    await snap(page, 'auth-cloud-synced.png');

    // Another phone changes the cloud copy: this phone downloads it.
    row.data = { ...row.data, userName: 'Ayşe Cloud' };
    row.updated_at = now();
    await page.goto(base + '/settings/account?plus=yearly');
    await page.waitForTimeout(3000);
    await page.goto(base + '/settings/account?plus=yearly');
    if (!(await visible(page, 'Ayşe Cloud'))) fail('cloud change not downloaded');
    else ok('change from another phone downloaded');

  }

  console.log('Conflict');
  {
    const page = (await open('/settings/data?plus=yearly', { ctx: main.ctx })).page;
    await page.waitForTimeout(3000);
    // Local change and cloud change at the same time.
    await page.goto(base + '/add-expense?plus=yearly');
    await page.getByLabel('Amount', { exact: true }).locator('visible=true').last().fill('12');
    const row = Object.values(db.rows)[0];
    row.data = { ...row.data, userName: 'Cloud Wins' };
    row.updated_at = now();
    await button(page, 'Save Expense').click();
    if (!(await visible(page, 'Which data should Miva keep?', 8000))) fail('conflict sheet not shown');
    else {
      await snap(page, 'auth-conflict.png');
      await page.getByRole('button', { name: /^Use cloud backup/ }).locator('visible=true').last().click();
      await page.goto(base + '/settings/account?plus=yearly');
      if (!(await visible(page, 'Cloud Wins'))) fail('conflict: cloud copy not used');
      else ok('conflict: user chose the cloud copy');
    }
  }

  console.log('Sign out, wrong password, sign in, restore on a new phone');
  {
    const { page } = await open('/settings/account?plus=yearly', { ctx: main.ctx });
    await button(page, 'Sign Out').click();
    if (!(await visible(page, 'Create Account'))) fail('sign out');
    else ok('signed out; data stays on the phone');
    await main.ctx.close();

    const fresh = await open('/');
    const p2 = fresh.page;
    await button(p2, 'Sign In').click();
    await field(p2, 'Email').fill('ayse@example.com');
    await field(p2, 'Password').fill('wrongpass1');
    await button(p2, 'Sign In').click();
    if (!(await visible(p2, 'Email or password is wrong.'))) fail('wrong password accepted');
    await button(p2, 'Forgot password?').click();
    await button(p2, 'Send Link').click();
    if (!(await visible(p2, 'Check your email for the link.'))) fail('reset link');
    else ok('wrong password refused; reset link sent');
    await button(p2, 'Sign In').click();
    await field(p2, 'Password').fill('goodpass123');
    await button(p2, 'Sign In').click();
    if (!(await visible(p2, 'Welcome back!'))) fail('new phone: restore offer missing');
    else {
      await snap(p2, 'auth-restore.png');
      await button(p2, 'Restore My Data').click();
      if (!(await visible(p2, 'Recent Transactions'))) fail('restore: home missing');
      else ok('new phone: cloud backup restored during onboarding');
    }

    console.log('Delete account');
    await p2.goto(base + '/settings/account?plus=yearly');
    await button(p2, 'Delete Account').click();
    if (!(await visible(p2, 'Delete your account?'))) fail('delete confirm');
    await button(p2, 'Delete Account').click();
    if (!(await visible(p2, 'Your account is deleted.'))) fail('delete account');
    else if (Object.keys(db.rows).length || Object.keys(db.users).length) fail('delete: server data left');
    else ok('account and cloud backup deleted');
    await fresh.ctx.close();
  }

  await browser.close();
  server.close();
  const real = errors.filter((e) => !/favicon/.test(e));
  if (real.length) { console.log('Console errors:'); real.slice(0, 10).forEach((e) => console.log('  ', e)); }
  if (failures.length || real.length) { console.log(`\n${failures.length} failures, ${real.length} console errors`); process.exit(1); }
  console.log('\nAll account checks passed');
})();
