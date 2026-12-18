/**
 * Miva visual + functional test (web, Playwright).
 * Run: npm run export:web && npm run visual
 * Screenshots → visual-output/. Fails on overflow, clipped money, unlabeled controls,
 * console errors or broken flows. Native platforms are NOT covered here (see check:native).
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
const ok = (m) => console.log('  ok', m);
const errors = [];

async function audit(page, label) {
  const r = await page.evaluate(() => {
    const vw = window.innerWidth;
    const outside = [];
    for (const el of document.querySelectorAll('div,span,img,input')) {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) continue;
      if (getComputedStyle(el).visibility === 'hidden') continue;
      if (b.left < -0.5 || b.right > vw + 0.5) outside.push(`${el.tagName} "${(el.textContent || '').slice(0, 30)}" ${Math.round(b.left)}..${Math.round(b.right)}`);
    }
    const clipped = [];
    for (const el of document.querySelectorAll('div[dir="auto"]')) {
      const t = el.textContent || '';
      const over = el.scrollWidth > el.clientWidth + 1;
      if (!over) continue;
      if (/[$€£₺]|\d[.,]\d\d/.test(t)) clipped.push('money: ' + t.slice(0, 40));
      else if (getComputedStyle(el).textOverflow !== 'ellipsis') clipped.push(t.slice(0, 40));
    }
    // Money must never wrap onto a second line ("$1,24" / "0.00").
    for (const el of document.querySelectorAll('div[dir="auto"]')) {
      const t = (el.textContent || '').trim();
      if (!/^[-+]?[$€£₺]?\s?[\d.,]+\s?[$€£₺]?$/.test(t) || !/\d[.,]\d\d$/.test(t)) continue;
      const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
      if (el.getBoundingClientRect().height > lh * 1.5) clipped.push('wrapped money: ' + t);
    }
    const unlabeled = [...document.querySelectorAll('[role="button"],[role="tab"],[role="radio"],[role="checkbox"],[role="switch"],input')]
      .filter((e) => e.getBoundingClientRect().width > 0 && !e.getAttribute('aria-label') && !e.getAttribute('placeholder')).length;
    return { overflowX: document.documentElement.scrollWidth > vw, outside: outside.slice(0, 5), clipped: clipped.slice(0, 5), unlabeled };
  });
  if (r.overflowX) fail(`${label}: horizontal overflow`);
  r.outside.forEach((o) => fail(`${label}: outside viewport ${o}`));
  r.clipped.forEach((c) => fail(`${label}: clipped text "${c}"`));
  if (r.unlabeled) fail(`${label}: ${r.unlabeled} controls without accessible label`);
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  // The app's Button ignores a repeat tap within 500 ms (double-tap guard). The test clicks far faster than a
  // person, so every page gets the web-only switch that turns the guard off.
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...a) => { const c = await newContext(...a); await c.addInitScript(() => { window.__mivaNoTapGuard = true; }); return c; };

  async function open(url, { width = 390, height = 844, locale = 'en-US' } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale });
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(`${url}@${width}: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`${url}@${width}: ${e.message}`));
    await page.goto(base + url);
    return { ctx, page };
  }
  async function snap(page, name) {
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(350);
    const text = (await page.innerText('body').catch(() => '')).trim();
    if (text.length < 8) fail(`${name}: screen is blank`);
    await page.screenshot({ path: path.join(out, name) });
    await audit(page, name);
    ok(name);
  }
  const visible = (page, text) => page.getByText(text, { exact: true }).locator('visible=true').first().waitFor({ timeout: 4000 }).then(() => true, () => false);
  const heading = (page, name) => page.getByRole('heading', { name, exact: true }).last().waitFor({ timeout: 4000 }).then(() => true, () => false);

  // ---------- Screenshots ----------
  const screens = [
    ['home', '/?state=fresh', 'Recent Transactions', 'Son İşlemler'],
    ['add-expense', '/add-expense?state=fresh', 'Choose Category', 'Kategori Seç'],
    ['add-income', '/add-income?state=fresh', 'Choose Category', 'Kategori Seç'],
    ['history', '/transactions?state=fresh', 'Transactions', 'İşlemler'],
    ['detail', '/transaction/t1?state=fresh', 'Monthly Category Status', 'Aylık Kategori Durumu'],
    ['detail-income', '/transaction/t6?state=fresh', 'Monthly Category Total', 'Aylık Kategori Toplamı'],
    ['edit', '/edit-transaction/t1?state=fresh', 'Save Changes', 'Değişiklikleri Kaydet'],
    ['stats', '/stats?state=fresh', 'Spending Breakdown', 'Harcama Dağılımı'],
    ['savings', '/savings?state=fresh', 'My Savings Goals', 'Birikim Hedeflerim'],
    ['profile', '/profile?state=fresh&plus=free', 'Help & Support', 'Yardım ve Destek'],
    ['balance', '/balance?state=fresh', 'Category Breakdown', 'Harcama Dağılımı'],
    ['budgets', '/budgets?state=fresh', 'Category Budgets', 'Kategori Bütçeleri'],
    ['daily', '/daily-limit?state=fresh', 'Last 7 Days', 'Son 7 Gün'],
    ['notifications', '/notifications?state=fresh', 'Notification Settings', 'Bildirim Ayarları'],
    ['goals', '/goals?state=fresh', 'Completed', 'Tamamlanan'],
    ['goal-detail', '/goal/g1?state=fresh', 'Activity', 'Hareketler'],
    ['new-goal', '/new-goal?state=fresh', 'Create Goal', 'Hedef Oluştur'],
    ['add-savings', '/add-savings?state=fresh&goal=g1', 'Add to Goal', 'Hedefe Ekle'],
    ['savings-history', '/savings-history?state=fresh', 'Contributions', 'Eklenenler'],
    ['edit-profile', '/edit-profile?state=fresh', 'Name', 'Ad'],
    ['settings-preferences', '/settings/preferences?state=fresh', 'App Appearance', 'Uygulama Görünümü'],
    ['settings-data', '/settings/data?state=fresh', 'Export as CSV', 'CSV Olarak Dışa Aktar'],
    ['settings-help', '/settings/help?state=fresh', 'About Miva', 'Miva Hakkında'],
    ['settings-plan', '/settings/plan?state=fresh&plus=free', 'Current Plan', 'Mevcut Plan'],
    ['settings-security', '/settings/security?state=fresh', 'Without cloud backup, nothing leaves this phone.', 'Bulut yedekleme açık değilse hiçbir veri bu telefondan çıkmaz.'],
    ['settings-account', '/settings/account?state=fresh', 'Member since', 'Kullanım başlangıcı'],
    ['passcode', '/passcode?state=fresh', 'Create Passcode', 'Şifre Oluştur'],
    ['categories', '/categories?state=fresh', 'Food & Drinks', 'Yeme & İçme'],
    ['category', '/category/food?state=fresh', 'See All', 'Tümünü Gör'],
    ['income-expenses', '/income-expenses?state=fresh', 'Net Balance', 'Net Bakiye'],
    ['comparisons', '/comparisons?state=fresh', 'vs Last Month', 'Geçen Aya Göre'],
    ['report', '/report?state=fresh', 'Share Report', 'Raporu Paylaş'],
    ['savings-rate', '/savings-rate?state=fresh', 'How is it calculated?', 'Nasıl hesaplanır?'],
    ['trends', '/trends?state=fresh', 'Highest', 'En Yüksek'],
    ['date-range', '/date-range?state=fresh&value=custom:2026-12-01:2026-12-31', 'Start Date', 'Başlangıç Tarihi'],
    ['vaults', '/vaults?state=fresh', 'Total in Vaults', 'Kasalardaki Toplam'],
    ['vault-detail', '/vault/v1?state=fresh', 'Linked Goal', 'Bağlı Hedef'],
    ['vault-form', '/vault-form?state=fresh', 'Vault Name', 'Kasa Adı'],
    ['vault-move', '/vault-move?state=fresh&vault=v1', 'Add to Vault', 'Kasaya Ekle'],
    ['challenges', '/challenges?state=fresh', 'Declutter & Save', 'Ayıkla ve Biriktir'],
    ['challenge', '/challenge/daily30?state=fresh', 'This Week', 'Bu Hafta'],
    ['challenge-done', '/challenge/noSpend7?state=fresh', 'Challenge Completed!', 'Görev Tamamlandı!'],
    ['goal-progress', '/goal-progress/g1?state=fresh', 'Est. Completion', 'Tahmini Bitiş'],
    ['savings-stats', '/savings-stats?state=fresh', 'Savings Growth', 'Birikim Artışı'],
  ];
  console.log('Screens × widths × languages');
  for (const [name, url, enWait, trWait] of screens) {
    for (const lang of ['en', 'tr']) {
      for (const w of [360, 390, 430]) {
        const { ctx, page } = await open(`${url}&lang=${lang}`, { width: w, height: 1000, locale: lang === 'tr' ? 'tr-TR' : 'en-US' });
        if (!(await visible(page, lang === 'tr' ? trWait : enWait))) fail(`${name}/${lang}/${w} did not render`);
        await snap(page, `${name}-${lang}-${w}.png`);
        await ctx.close();
      }
    }
  }

  // ES / PT / FR / DE: every screen at the narrowest width (longest words, most overflow risk).
  console.log('Screens × added languages (360 px)');
  const LOCALES = { es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE' };
  for (const [name, url, enWait] of screens) {
    for (const [lang, locale] of Object.entries(LOCALES)) {
      const { ctx, page } = await open(`${url}&lang=${lang}`, { width: 360, height: 1000, locale });
      await page.waitForTimeout(900);
      // Words that are the same in English and the target language are not a missing translation.
      const SAME = { fr: ['Transactions', 'Notifications'], de: ['Name'] };
      if (enWait.length > 4 && !(SAME[lang] || []).includes(enWait) && (await page.getByText(enWait, { exact: true }).locator('visible=true').count())) fail(`${name}/${lang}: English text "${enWait}" still shown`);
      await snap(page, `${name}-${lang}-360.png`);
      await ctx.close();
    }
  }

  console.log('States');
  for (const st of ['loading', 'empty', 'error', 'stress']) {
    for (const [name, url] of [['home', '/'], ['history', '/transactions'], ['detail', '/transaction/t1'], ['stats', '/stats'], ['savings', '/savings'], ['profile', '/profile'], ['balance', '/balance'], ['budgets', '/budgets'], ['daily', '/daily-limit'], ['notifications', '/notifications'], ['goals', '/goals'], ['goal-detail', '/goal/sg1'], ['savings-history', '/savings-history'], ['add-savings', '/add-savings'], ['new-goal', '/new-goal'], ['edit-profile', '/edit-profile'], ['vaults', '/vaults'], ['challenges', '/challenges'], ['savings-stats', '/savings-stats']]) {
      const { ctx, page } = await open(`${url}?state=${st}`, { height: 1000 });
      await page.waitForTimeout(500);
      await snap(page, `${name}-state-${st}-390.png`);
      await ctx.close();
    }
  }
  {
    for (const [name, url] of [['home', '/'], ['stats', '/stats'], ['savings', '/savings'], ['profile', '/profile'], ['balance', '/balance'], ['budgets', '/budgets'], ['daily', '/daily-limit'], ['goal-detail', '/goal/sg1']]) {
      const { ctx, page } = await open(`${url}?state=stress`, { width: 360, height: 1000 });
      await snap(page, `${name}-state-stress-360.png`);
      await ctx.close();
    }
  }
  console.log('Text scaling (zoom 130%)');
  for (const [name, url] of [['home', '/?state=fresh'], ['add-expense', '/add-expense?state=fresh'], ['history', '/transactions?state=fresh'], ['detail', '/transaction/t1?state=fresh'], ['stats', '/stats?state=fresh'], ['savings', '/savings?state=fresh'], ['profile', '/profile?state=fresh'], ['balance', '/balance?state=fresh'], ['budgets', '/budgets?state=fresh'], ['daily', '/daily-limit?state=fresh'], ['notifications', '/notifications?state=fresh'], ['goal-detail', '/goal/g1?state=fresh'], ['add-savings', '/add-savings?state=fresh&goal=g1'], ['new-goal', '/new-goal?state=fresh'], ['settings-preferences', '/settings/preferences?state=fresh']]) {
    const { ctx, page } = await open(url, { height: 1000 });
    await page.waitForTimeout(400);
    await page.addStyleTag({ content: 'html{zoom:1.3}' });
    await snap(page, `${name}-zoom130-390.png`);
    await ctx.close();
  }

  // ---------- Functional ----------
  console.log('Tablet widths (centred column)');
  for (const width of [820, 1024]) for (const [name, url] of [['home', '/?state=fresh'], ['stats', '/stats?state=fresh'], ['savings', '/savings?state=fresh'], ['profile', '/profile?state=fresh&plus=free'], ['add-expense', '/add-expense?state=fresh'], ['plus', '/plus?state=fresh&plus=free']]) {
    const { ctx, page } = await open(url, { width, height: width === 820 ? 1180 : 1366 });
    await page.waitForTimeout(900);
    await snap(page, `tablet-${name}-${width}.png`);
    const wide = await page.evaluate(() => Math.max(...[...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).backgroundColor === 'rgb(254, 241, 246)').map((d) => d.getBoundingClientRect().width), 0));
    if (wide > 601) fail(`tablet-${name}-${width}: a card is ${Math.round(wide)} px wide (max 600)`);
    await ctx.close();
  }

  console.log('Functional: navigation');
  {
    const { ctx, page } = await open('/?state=fresh');
    await visible(page, 'Recent Transactions');
    for (const [sel, title] of [
      ['[aria-label="Add Expense"]', 'Add Expense'],
      ['[aria-label="Add Income"]', 'Add Income'],
      ['[aria-label="Budgets"]', 'Monthly Budget'],
      ['[aria-label="Goals"]', 'My Goals'],
      ['[aria-label^="Available Balance"]', 'Balance Detail'],
      ['[aria-label="Notifications"]', 'Notifications'],
      ['[aria-label^="See All"]', 'Transaction History'],
      ['[aria-label^="Coffee Shop"]', 'Transaction Details'],
      ['[aria-label^="Daily Limit"]', 'Daily Limit'],
    ]) {
      await page.locator(sel).first().click();
      if (!(await heading(page, title))) fail(`tap ${sel} did not open "${title}"`);
      await page.locator('[aria-label="Back"]').last().click();
      if (!(await visible(page, 'Recent Transactions'))) fail(`back from "${title}" did not return Home`);
      else ok(`nav ${title}`);
    }
    for (const [tab, marker] of [['Stats', 'Spending Breakdown'], ['Savings', 'My Savings Goals'], ['Profile', 'Help & Support'], ['Home', 'Recent Transactions']]) {
      await page.getByRole('tab', { name: tab }).click();
      const good = await visible(page, marker);
      if (!good) fail(`tab ${tab}`);
      else ok(`tab ${tab}`);
    }
    await ctx.close();
  }

  console.log('Functional: add expense');
  {
    const { ctx, page } = await open('/?state=fresh');
    await visible(page, 'Recent Transactions');
    await page.locator('[aria-label="Add Expense"]').click();
    await heading(page, 'Add Expense');
    await page.getByRole('button', { name: 'Save Expense' }).click();
    if (!(await visible(page, 'Enter an amount greater than zero.'))) fail('empty amount did not show validation');
    else ok('validation: empty amount');
    const amount = page.getByLabel('Amount', { exact: true }).locator('visible=true').last();
    await amount.fill('12a.345');
    const v = await amount.inputValue();
    if (v !== '12.34') fail(`amount sanitizing gave "${v}"`);
    else ok('amount sanitizing 12a.345 → 12.34');
    await page.getByRole('radio', { name: 'Entertainment' }).click();
    await page.getByRole('button', { name: /^Date:/ }).click();
    await visible(page, 'Select Date');
    const days = page.locator('[role="button"][aria-disabled="true"]');
    ok(`calendar opened (${await days.count()} disabled future days)`);
    await page.keyboard.press('Escape');
    await page.locator('[aria-label="Close"]').first().click().catch(() => {});
    await page.getByLabel('Note').fill('Cinema night');
    await page.getByRole('button', { name: /^Payment Method/ }).click();
    await page.getByRole('radio', { name: 'Cash' }).click();
    if (!(await page.locator('[aria-label="Payment Method: Cash"]').first().waitFor({ timeout: 3000 }).then(() => true, () => false))) fail('payment method did not change');
    else ok('payment method → Cash');
    await page.getByRole('switch', { name: 'Recurring Expense' }).click().catch(() => page.getByLabel('Recurring Expense').click());
    await snap(page, 'flow-add-expense-filled-390.png');
    await page.getByRole('button', { name: 'Save Expense' }).click();
    if (!(await visible(page, 'Cinema night'))) fail('saved expense not on Home');
    else ok('saved expense appears on Home');
    if (!(await visible(page, '-$12.34'))) fail('amount -$12.34 not shown on Home');
    await page.locator('[aria-label^="See All"]').click();
    if (!(await visible(page, 'Cinema night • ' + ''))) {
      const ok2 = await page.getByText(/Cinema night •/).first().waitFor({ timeout: 3000 }).then(() => true, () => false);
      if (!ok2) fail('saved expense not in history');
      else ok('saved expense appears in history');
    }
    await ctx.close();
  }

  console.log('Functional: add income (TR) + kind switch');
  {
    const { ctx, page } = await open('/add-income?state=fresh&lang=tr', { locale: 'tr-TR' });
    await heading(page, 'Gelir Ekle');
    await page.getByLabel('Tutar', { exact: true }).locator('visible=true').last().fill('1500,5');
    await page.getByRole('radio', { name: 'Serbest İş' }).click();
    await page.getByRole('tab', { name: 'Gider' }).click();
    if (!(await heading(page, 'Gider Ekle'))) fail('switching to Gider did not change title');
    else ok('segment Gelir → Gider changes form');
    await page.getByRole('tab', { name: 'Gelir' }).click();
    await page.getByRole('radio', { name: 'Serbest İş' }).click();
    await page.getByRole('button', { name: 'Geliri Kaydet' }).click();
    await page.goto(base + '/transactions?state=fresh&lang=tr');
    // fresh state reloads, so check via in-app navigation instead
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/?state=fresh&lang=tr', { locale: 'tr-TR' });
    await visible(page, 'Son İşlemler');
    await page.locator('[aria-label="Gelir Ekle"]').click();
    await page.getByLabel('Tutar', { exact: true }).locator('visible=true').last().fill('1500,5');
    await page.getByRole('radio', { name: 'Serbest İş' }).click();
    await page.getByRole('button', { name: 'Geliri Kaydet' }).click();
    if (!(await page.getByText('+₺1.500,50').first().waitFor({ timeout: 4000 }).then(() => true, () => false))) fail('TR income +₺1.500,50 not on Home');
    else ok('TR income saved and formatted +₺1.500,50');
    await ctx.close();
  }

  console.log('Functional: history filters');
  {
    const { ctx, page } = await open('/transactions?state=fresh');
    await visible(page, 'Transactions');
    await page.getByRole('tab', { name: 'Income', exact: true }).click();
    if (!(await visible(page, 'Income Breakdown'))) fail('income filter did not switch breakdown');
    else ok('segment Income → Income Breakdown');
    const expenseRows = await page.getByText('Food & Drinks', { exact: true }).count();
    if (expenseRows) fail('income filter still lists expenses');
    await page.getByRole('tab', { name: 'All', exact: true }).click();
    await page.getByRole('button', { name: 'Filter' }).click();
    await page.getByRole('checkbox', { name: 'Health' }).click();
    await page.getByRole('button', { name: 'Apply' }).click();
    await page.waitForTimeout(300);
    const rows = await page.locator('[role="button"][aria-label*=", Health, "]').count();
    const others = await page.locator('[role="button"][aria-label*=", Shopping, "]').count();
    if (rows < 1 || others > 0) fail(`category filter rows=${rows} others=${others}`);
    else ok('category filter Health');
    await page.getByRole('button', { name: 'Previous month' }).click();
    await page.waitForTimeout(300);
    await snap(page, 'flow-history-prev-month-filtered-390.png');
    const next = page.getByRole('button', { name: 'Next month' });
    await next.click();
    const disabled = await next.getAttribute('aria-disabled');
    if (disabled !== 'true') fail('next month should be disabled at current month');
    else ok('month stepper stops at current month');
    await ctx.close();
  }

  console.log('Functional: transaction detail, edit, delete');
  {
    const { ctx, page } = await open('/?state=fresh');
    await visible(page, 'Recent Transactions');
    await page.locator('[aria-label^="Coffee Shop"]').first().click();
    await heading(page, 'Transaction Details');
    for (const t of ['Food & Drinks', '-$4.90', 'Coffee Shop', 'Card', 'Monthly Category Status', '$212.80 / $300.00', '71%']) {
      if (!(await visible(page, t))) fail(`detail missing "${t}"`);
    }
    ok('detail shows category, amount, note, payment, category budget 71%');
    await page.getByRole('button', { name: 'Delete' }).click();
    await visible(page, 'Delete this transaction?');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.waitForTimeout(300);
    if (!(await heading(page, 'Transaction Details'))) fail('cancel delete left detail');
    else ok('delete → cancel keeps transaction');
    await page.getByRole('button', { name: 'Edit' }).click();
    if (!(await heading(page, 'Edit Transaction'))) fail('edit did not open');
    const amount = page.getByLabel('Amount', { exact: true }).locator('visible=true').last();
    if ((await amount.inputValue()) !== '4.90') fail(`edit amount prefill "${await amount.inputValue()}"`);
    else ok('edit form prefilled (4.90)');
    await amount.fill('10');
    await page.getByRole('textbox', { name: 'Note' }).fill('Coffee with friends');
    await page.getByRole('radio', { name: 'Shopping' }).click();
    await snap(page, 'flow-edit-filled-390.png');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    if (!(await heading(page, 'Transaction Details'))) fail('save changes did not return to detail');
    for (const t of ['-$10.00', 'Coffee with friends', 'Shopping']) if (!(await visible(page, t))) fail(`edited detail missing "${t}"`);
    ok('edit saved: amount, note, category updated on detail');
    await page.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('button', { name: 'Delete' }).last().click();
    if (!(await visible(page, 'Recent Transactions'))) fail('delete did not return Home');
    const left = await page.getByText('Coffee with friends', { exact: true }).locator('visible=true').count();
    if (left) fail('deleted transaction still on Home');
    else ok('delete confirmed: removed from Home');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/transaction/nope?state=fresh');
    if (!(await visible(page, 'Transaction not found'))) fail('unknown id did not show not-found state');
    else ok('unknown id → not found state');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/transaction/t1?state=fresh&lang=tr', { locale: 'tr-TR' });
    for (const t of ['Yeme & İçme', '-₺4,90', 'Aylık Kategori Durumu', '₺212,80 / ₺300,00', '%71', 'Düzenle', 'Sil']) if (!(await visible(page, t))) fail(`TR detail missing "${t}"`);
    ok('TR detail wording and formatting');
    await ctx.close();
  }

  console.log('Functional: stats');
  {
    const { ctx, page } = await open('/stats?state=fresh');
    await visible(page, 'Spending Breakdown');
    for (const t of ['$2,500.00', '$760.00', '$1,740.00', '69.6%', 'You saved $1,740.00 of your $2,500.00 income.']) if (!(await visible(page, t))) fail(`stats this month missing "${t}"`);
    ok('stats this month: income, expenses, saved, savings rate');
    await page.getByRole('button', { name: /^Period:/ }).click();
    if (!(await heading(page, 'Select Date Range'))) fail('period pill did not open Select Date Range');
    await page.getByRole('radio', { name: 'Last Month' }).click();
    await page.getByRole('button', { name: 'Apply' }).click();
    if (!(await page.locator('[aria-label="Period: Last Month"]').first().waitFor({ timeout: 3000 }).then(() => true, () => false))) fail('period did not change');
    for (const t of ['$400.00', '$12.99', '$387.01']) if (!(await visible(page, t))) fail(`stats last month missing "${t}"`);
    ok('period Last Month recalculates from real data');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/stats?state=empty');
    if (!(await visible(page, 'No expenses in this period.')) || !(await visible(page, 'Add income to see your savings rate.'))) fail('stats empty state');
    else ok('stats empty state');
    await ctx.close();
  }

  console.log('Functional: stats detail screens');
  {
    const { ctx, page } = await open('/stats?state=fresh');
    await visible(page, 'Spending Breakdown');
    const back = async (marker = 'Spending Breakdown') => {
      await page.locator('[aria-label="Back"]').last().click();
      return visible(page, marker);
    };
    await page.locator('[aria-label="See All: Categories"]').locator('visible=true').first().click();
    if (!(await heading(page, 'Categories')) || !(await visible(page, '$212.80'))) fail('See All did not open Categories');
    else ok('Stats See All → Categories with real totals');
    await page.locator('[aria-label^="Food & Drinks"]').locator('visible=true').first().click();
    if (!(await heading(page, 'Food & Drinks')) || !(await visible(page, '28% of total expenses')) || !(await visible(page, 'Transactions (3)'))) fail('category detail');
    else ok('Categories → Food & Drinks detail (share, 3 transactions)');
    await page.locator('[aria-label="See All: Food & Drinks"]').locator('visible=true').first().click();
    if (!(await heading(page, 'Transaction History'))) fail('category See All did not open history');
    else ok('category See All → filtered history');
    await back('See All');
    await back('Food & Drinks');
    await back();
    await page.locator('[aria-label^="Shopping 24%"]').locator('visible=true').first().click();
    if (!(await heading(page, 'Shopping'))) fail('donut legend row did not open category');
    else ok('donut legend row → category detail');
    await back();
    await page.locator('[aria-label^="Income vs Expenses:"]').locator('visible=true').first().click();
    if (!(await heading(page, 'Income vs Expenses')) || !(await visible(page, '$1,740.00'))) fail('tiles did not open Income vs Expenses');
    else ok('stat tiles → Income vs Expenses (net balance)');
    await back();
    await page.locator('[aria-label^="Savings Rate 69.6%"]').locator('visible=true').first().click();
    if (!(await heading(page, 'Savings Rate')) || !(await visible(page, '= $1,740.00 ÷ $2,500.00 × 100')) || !(await visible(page, '= 69.6%'))) fail('savings rate detail formula');
    else ok('Savings Rate detail fills the formula with real values');
    await back();
    for (const [row, title, marker] of [['Comparisons', 'Comparisons', 'vs Last Month'], ['Budget Analysis', 'Monthly Budget', 'Category Budgets'], ['Monthly Report', 'Monthly Report', 'Total Income'], ['Trends', 'Trends', 'Highest']]) {
      await page.getByRole('button', { name: row, exact: true }).locator('visible=true').first().click();
      if (!(await heading(page, title)) || !(await visible(page, marker))) fail(`Reports → ${row}`);
      else ok(`Reports → ${row}`);
      await back();
    }
    // Custom range: start after end is refused, a valid range relabels the pill.
    await page.getByRole('button', { name: /^Period:/ }).locator('visible=true').first().click();
    await page.getByRole('radio', { name: 'Custom Range' }).click();
    if (!(await visible(page, 'Start Date'))) fail('custom range fields missing');
    await page.getByRole('button', { name: 'Apply' }).click();
    const n = new Date();
    const f = (d, y) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}) });
    const want = `Period: ${f(new Date(n.getFullYear(), n.getMonth(), 1), false)} – ${f(new Date(n.getFullYear(), n.getMonth() + 1, 0), true)}`;
    if (!(await page.locator(`[aria-label="${want}"]`).first().waitFor({ timeout: 3000 }).then(() => true, () => false))) fail(`custom range label, expected "${want}"`);
    else ok(`custom range applied (${want})`);
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/comparisons?state=fresh');
    await visible(page, 'vs Last Month');
    await page.getByRole('tab', { name: 'Yearly' }).click();
    if (!(await visible(page, 'vs Last Year'))) fail('comparisons yearly');
    else ok('comparisons Monthly → Yearly');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/report?state=fresh');
    await visible(page, 'Share Report');
    await page.getByRole('button', { name: 'Previous month' }).click();
    if (!(await visible(page, 'Your November Summary')) || !(await visible(page, '$12.99'))) fail('report previous month');
    else ok('report steps to November with that month\'s figures');
    const dl = page.waitForEvent('download', { timeout: 4000 }).catch(() => null);
    await page.getByRole('button', { name: 'Share Report' }).click();
    const file = await dl;
    if (!file || !(await visible(page, 'Report downloaded.'))) fail('report share/download');
    else ok(`report downloaded as ${file.suggestedFilename()}`);
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/trends?state=fresh');
    await visible(page, 'Highest');
    await page.getByRole('tab', { name: 'Income' }).click();
    await page.getByRole('tab', { name: 'Last 12 Months' }).click();
    if (!(await visible(page, '$2,500'))) fail('trends income 12 months');
    else ok('trends Income · 12 months');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/budgets?state=fresh');
    await visible(page, 'Category Budgets');
    await page.locator('[aria-label^="Shopping"]').locator('visible=true').first().click();
    await page.getByLabel('Amount', { exact: true }).locator('visible=true').last().fill('200');
    await page.getByRole('button', { name: 'Save' }).click();
    const now = new Date();
    const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
    const perDay = '$' + (Math.floor(1760 / daysLeft) / 100).toFixed(2);
    if (!(await visible(page, `You’re close to your Shopping budget. Keep it under ${perDay} a day for the rest of the month.`))) fail(`budget tip (near) missing (${perDay})`);
    else ok(`budget tip (near): ${perDay} a day`);
    await ctx.close();
  }

  console.log('Functional: savings');
  {
    const { ctx, page } = await open('/savings?state=fresh');
    await visible(page, 'My Savings Goals');
    for (const t of ['$3,850.00', 'of $7,500.00', '51%', 'Travel to Japan ✈️', '$800.00 of $1,500.00', '53%']) if (!(await visible(page, t))) fail(`savings missing "${t}"`);
    ok('savings totals and goal rows');
    for (const [sel, title] of [['[aria-label^="Travel to Japan"]', 'Goal Detail'], ['[aria-label="New Goal"]', 'New Goal'], ['[aria-label="Add Money"]', 'Add Savings'], ['[aria-label="Vaults"]', 'My Vaults'], ['[aria-label="Challenges"]', 'Challenges'], ['[aria-label="Savings Statistics"]', 'Savings Statistics'], ['[aria-label="Contribution History"]', 'Savings History'], ['[aria-label^="See All"]', 'My Goals']]) {
      await page.locator(sel).locator('visible=true').first().click();
      if (!(await heading(page, title))) fail(`savings: ${sel} did not open "${title}"`);
      else ok(`savings → ${title}`);
      await page.locator('[aria-label="Back"]').last().click();
      await visible(page, 'My Savings Goals');
    }
    await page.locator('[aria-label="Completed Goals"]').locator('visible=true').first().click();
    if (!(await heading(page, 'My Goals')) || !(await visible(page, 'No completed goals yet'))) fail('Completed Goals did not open the Completed list');
    else ok('savings → Completed Goals');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/savings?state=empty');
    if (!(await visible(page, 'No savings goals yet'))) fail('savings empty state');
    else ok('savings empty state');
    await ctx.close();
  }

  console.log('Functional: vaults');
  {
    const { ctx, page } = await open('/vaults?state=fresh');
    await visible(page, 'Total in Vaults');
    if (!(await visible(page, '$4,500.00'))) fail('vault total');
    else ok('vaults total $4,500.00');
    const tap = (sel) => page.locator(sel).locator('visible=true').first().click();
    await tap('[aria-label^="Vacation Fund"]');
    if (!(await heading(page, 'Vacation Fund ✈️')) || !(await visible(page, 'Linked Goal')) || !(await visible(page, '+$600.00'))) fail('vault detail');
    else ok('vault detail: balance, linked goal, activity');
    await tap('[aria-label="Add Money"]');
    const amt = () => page.getByLabel('Amount', { exact: true }).locator('visible=true').last();
    await amt().fill('50');
    await page.getByRole('button', { name: 'Add to Vault' }).locator('visible=true').last().click();
    if (!(await visible(page, '$1,250.00')) || !(await visible(page, '+$50.00'))) fail('vault deposit');
    else ok('add $50 to vault → $1,250.00');
    await tap('[aria-label="Withdraw"]');
    await amt().fill('5000');
    await page.getByRole('button', { name: 'Withdraw from Vault' }).locator('visible=true').last().click();
    if (!(await visible(page, 'You can withdraw up to $1,250.00.'))) fail('vault over-withdraw not refused');
    await page.waitForTimeout(600); // Button ignores a repeat tap within 500 ms (double-tap guard).
    await amt().fill('250');
    await page.getByRole('button', { name: 'Withdraw from Vault' }).locator('visible=true').last().click();
    if (!(await visible(page, '$1,000.00')) || !(await visible(page, '-$250.00'))) fail('vault withdraw');
    else ok('withdraw: too much refused, $250 taken out');
    await page.locator('[aria-label="Back"]').locator('visible=true').last().click();
    if (!(await visible(page, '$4,300.00'))) fail('vault total after moves');
    else ok('vault total updated to $4,300.00');
    await tap('[aria-label="New Vault"]');
    await page.getByRole('button', { name: 'Create Vault' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Enter a vault name.'))) fail('empty vault name accepted');
    await page.waitForTimeout(600); // Button ignores a repeat tap within 500 ms (double-tap guard).
    await page.getByLabel('Vault Name', { exact: true }).locator('visible=true').last().fill('Bike');
    await page.getByRole('switch', { name: 'Goal Linked' }).locator('visible=true').last().click();
    await page.getByRole('button', { name: 'Create Vault' }).locator('visible=true').last().click();
    if (!(await heading(page, 'Bike')) || !(await visible(page, 'Linked Goal'))) fail('create vault');
    else ok('create vault "Bike" linked to a goal (empty name refused)');
    await tap('[aria-label="Edit"]');
    await page.getByRole('button', { name: 'Delete Vault' }).locator('visible=true').last().click();
    await page.getByRole('button', { name: 'Delete Vault' }).locator('visible=true').last().click();
    if (!(await heading(page, 'My Vaults')) || (await page.getByText('Bike', { exact: true }).locator('visible=true').count())) fail('delete vault');
    else ok('delete vault');
    await ctx.close();
  }

  console.log('Functional: challenges');
  {
    const { ctx, page } = await open('/challenges?state=fresh');
    await visible(page, 'Fun saving challenges to build better money habits.');
    const tap = (sel) => page.locator(sel).locator('visible=true').first().click();
    await page.getByRole('tab', { name: 'Active' }).click();
    if (!(await visible(page, '30 Day Savings Challenge')) || (await page.getByText('Declutter & Save', { exact: true }).locator('visible=true').count())) fail('active filter');
    await page.getByRole('tab', { name: 'Completed' }).click();
    if (!(await visible(page, 'No Spend 7 Days'))) fail('completed filter');
    else ok('challenge filters All / Active / Completed');
    await page.getByRole('tab', { name: 'All' }).click();
    await tap('[aria-label^="30 Day Savings Challenge"]');
    if (!(await visible(page, 'Day 12 of 30')) || !(await visible(page, '$110.00 / $300.00'))) fail('daily challenge progress');
    await page.getByRole('button', { name: /^Add Today’s Savings/ }).locator('visible=true').last().click();
    if (!(await visible(page, '$120.00 / $300.00')) || !(await visible(page, 'Done for today. See you tomorrow!'))) fail('daily check-in');
    else ok('30-day challenge: today checked in ($110 → $120), once a day');
    await page.locator('[aria-label="Back"]').locator('visible=true').last().click();
    await tap('[aria-label^="Save $100 in 14 Days"]');
    await page.getByRole('button', { name: 'Start Challenge' }).locator('visible=true').last().click();
    await page.getByRole('button', { name: 'Add Savings' }).locator('visible=true').last().click();
    await page.getByLabel('Amount', { exact: true }).locator('visible=true').last().fill('60');
    await page.getByRole('button', { name: 'Add Savings' }).locator('visible=true').last().click();
    if (!(await visible(page, '$60.00 / $100.00'))) fail('target challenge add');
    await page.getByRole('button', { name: 'Add Savings' }).locator('visible=true').last().click();
    await page.getByLabel('Amount', { exact: true }).locator('visible=true').last().fill('40');
    await page.getByRole('button', { name: 'Add Savings' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Challenge Completed!')) || !(await visible(page, 'You saved $100.00!'))) fail('target challenge complete');
    else ok('start "Save $100 in 14 Days", add $60 + $40 → completed');
    await page.locator('[aria-label="Back"]').locator('visible=true').last().click();
    await tap('[aria-label^="Declutter & Save"]');
    await page.getByRole('button', { name: 'Start Challenge' }).locator('visible=true').last().click();
    await page.getByRole('button', { name: 'Stop Challenge' }).locator('visible=true').last().click();
    if (!(await page.getByRole('button', { name: 'Start Again' }).locator('visible=true').count())) fail('stop challenge');
    else ok('start and stop a challenge');
    await ctx.close();
  }

  console.log('Functional: goal progress and savings statistics');
  {
    const { ctx, page } = await open('/goal/g1?state=fresh');
    await visible(page, 'Activity');
    await page.locator('[aria-label="Goal Progress"]').locator('visible=true').first().click();
    if (!(await heading(page, 'Goal Progress')) || !(await visible(page, '$1,500.00')) || !(await visible(page, '$800.00'))) fail('goal progress');
    await page.getByRole('tab', { name: 'Weekly' }).click();
    await page.getByRole('tab', { name: 'Yearly' }).click();
    if (!(await visible(page, String(new Date().getFullYear())))) fail('goal progress yearly');
    else ok('goal detail → Goal Progress (monthly, weekly, yearly)');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/savings-stats?state=fresh');
    await visible(page, 'Savings Growth');
    for (const t of ['$3,850.00', '$7,500.00', 'You’re 51% of the way to your total savings goal! Keep going!']) if (!(await visible(page, t))) fail(`savings stats missing "${t}"`);
    await page.getByRole('tab', { name: 'By Goal' }).click();
    if (!(await visible(page, '52% of saved'))) fail('savings stats by goal');
    else ok('savings statistics overview and by goal');
    await ctx.close();
  }

  console.log('Functional: profile');
  {
    const { ctx, page } = await open('/profile?state=fresh&plus=free');
    await visible(page, 'Help & Support');
    for (const t of ['Alex', 'Free Plan', '3', '$3,850', '128', 'Free']) if (!(await visible(page, t))) fail(`profile missing "${t}"`);
    ok('profile header and tiles (3 goals, $3,850 saved, 128 days)');
    for (const [label, title] of [['Edit Profile', 'Edit Profile'], ['Account', 'Account'], ['Plan & Subscription, Free', 'Plan & Subscription'], ['Preferences', 'Preferences'], ['Data & Backup', 'Data & Backup'], ['Security', 'Security'], ['Help & Support', 'Help & Support']]) {
      await page.locator(`[aria-label="${label}"]`).first().click();
      if (!(await heading(page, title))) fail(`profile: ${label} did not open "${title}"`);
      else ok(`profile → ${title}`);
      await page.locator('[aria-label="Back"]').last().click();
      await visible(page, 'Free Plan');
    }
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/profile?state=fresh&plus=free&lang=tr', { locale: 'tr-TR' });
    for (const t of ['Ücretsiz Plan', '₺3.850', 'Yardım ve Destek']) if (!(await visible(page, t))) fail(`TR profile missing "${t}"`);
    ok('TR profile');
    await ctx.close();
  }

  console.log('Functional: balance detail');
  {
    const { ctx, page } = await open('/balance?state=fresh');
    await visible(page, 'Category Breakdown');
    for (const t of ['$1,240.00', 'of $2,000.00', '62%', '$2,500.00', '$760.00', '$1,740.00', 'Food & Drinks', '$212.80']) if (!(await visible(page, t))) fail(`balance overview missing "${t}"`);
    ok('balance overview: hero, tiles, category breakdown');
    await page.getByRole('tab', { name: 'Income', exact: true }).click();
    if (!(await visible(page, 'Monthly Income Trend')) || !(await visible(page, 'Salary'))) fail('balance income tab');
    else ok('balance income tab: categories + trend');
    await page.getByRole('tab', { name: 'Last Month', exact: true }).click();
    if (!(await visible(page, '$400.00'))) fail('balance income last month');
    else ok('balance period Last Month recalculates');
    await page.getByRole('tab', { name: 'This Month', exact: true }).click();
    await page.getByRole('tab', { name: 'Expense', exact: true }).click();
    await page.locator('[aria-label^="Food & Drinks"]').first().click();
    if (!(await heading(page, 'Transaction History'))) fail('balance category did not open history');
    else if (!(await page.locator('[aria-label="Filter"]').first().waitFor({ timeout: 3000 }).then(() => true, () => false)) || !(await page.getByText(/^Coffee Shop/).locator('visible=true').first().waitFor({ timeout: 3000 }).then(() => true, () => false))) fail('history not filtered to category');
    else if (await page.getByText('Online Shopping', { exact: true }).locator('visible=true').count()) fail('history shows other categories after deep link');
    else ok('balance category → history filtered to Food & Drinks');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/balance?state=fresh&lang=tr', { locale: 'tr-TR' });
    for (const t of ['Bakiye Detayı', 'Genel Bakış', 'Harcama Dağılımı', 'Bu Ay', '₺1.240,00']) if (!(await visible(page, t))) fail(`TR balance missing "${t}"`);
    ok('TR balance detail');
    await ctx.close();
  }

  console.log('Functional: monthly budget');
  {
    const { ctx, page } = await open('/budgets?state=fresh');
    await visible(page, 'Category Budgets');
    for (const t of ['$760.00', '$2,000.00', '$1,240.00', '38%', '$212.80 / $300.00', '71%', '$0.00 · no limit']) if (!(await visible(page, t))) fail(`budgets missing "${t}"`);
    ok('budgets: donut legend and category limits');
    await page.locator('[aria-label^="Change monthly budget"]').click();
    const amt = page.getByLabel('Amount', { exact: true }).locator('visible=true').last();
    await amt.fill('0');
    await page.getByRole('button', { name: 'Save' }).click();
    if (!(await visible(page, 'Enter a budget greater than zero.'))) fail('budget zero not rejected');
    await page.waitForTimeout(600); // Button ignores a repeat tap within 500 ms (double-tap guard).
    await amt.fill('2500');
    await page.getByRole('button', { name: 'Save' }).click();
    if (!(await visible(page, '$2,500.00')) || !(await visible(page, '$1,740.00'))) fail('monthly budget not updated');
    else ok('edit monthly budget (zero rejected, 2500 saved)');
    await page.locator('[aria-label^="Food & Drinks"]').first().click();
    await amt.fill('200');
    await page.getByRole('button', { name: 'Save' }).click();
    if (!(await visible(page, '$212.80 / $200.00')) || !(await visible(page, '106%'))) fail('category limit not updated');
    else ok('edit Food & Drinks limit → over limit 106%');
    if (!(await visible(page, 'Food & Drinks is $12.80 over its limit this month.'))) fail('budget tip (over) missing');
    else ok('budget tip names the category over its limit');
    await page.locator('[aria-label^="Personal Care"]').first().click();
    await amt.fill('50');
    await page.getByRole('button', { name: 'Save' }).click();
    if (!(await visible(page, '$0.00 / $50.00'))) fail('new category limit not added');
    await page.locator('[aria-label^="Personal Care"]').first().click();
    await page.getByRole('button', { name: 'Remove Limit' }).click();
    if (!(await visible(page, '$0.00 · no limit'))) fail('limit not removed');
    else ok('add and remove a category limit');
    // The over-limit category now raises a budget alert (Home → bell).
    await page.locator('[aria-label="Back"]').last().click();
    await visible(page, 'Recent Transactions');
    await page.locator('[aria-label="Notifications"]').first().click();
    await visible(page, 'Notification Settings');
    if (!(await visible(page, 'Food & Drinks is over its limit')) || !(await visible(page, '106% of this month’s Food & Drinks limit used.'))) fail('category over-limit alert missing');
    else ok('over-limit category → budget alert');
    await page.getByRole('switch', { name: 'Budget Alerts' }).click();
    if (await page.getByText('Food & Drinks is over its limit', { exact: true }).locator('visible=true').count()) fail('budget alerts not hidden');
    else ok('Budget Alerts switch hides budget alerts');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/budgets?state=fresh');
    await visible(page, 'Category Budgets');
    await page.getByRole('button', { name: 'Previous month' }).click();
    if (!(await visible(page, '$12.99'))) fail('budgets previous month');
    else ok('budgets previous month uses that month\'s spending');
    await ctx.close();
  }

  console.log('Functional: daily limit');
  {
    const { ctx, page } = await open('/daily-limit?state=fresh');
    await visible(page, 'Last 7 Days');
    const now = new Date();
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const limit = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Math.round(200000 / days) / 100);
    if (!(await visible(page, limit))) fail(`daily limit ${limit} not shown`);
    if (!(await visible(page, `Monthly budget $2,000.00 ÷ ${days} days = ${limit} a day.`))) fail('daily limit explanation');
    if (!(await visible(page, String(days - now.getDate() + 1)))) fail('days left');
    if (!(await visible(page, 'Coffee Shop • 10:24 AM')) && !(await visible(page, 'No spending today'))) fail('today list');
    ok(`daily limit ${limit}, explanation, days left, today list`);
    await ctx.close();
  }

  console.log('Functional: notifications');
  {
    const { ctx, page } = await open('/notifications?state=fresh');
    await visible(page, 'Notification Settings');
    if (!(await visible(page, 'Travel to Japan ✈️: halfway there'))) fail('goal update missing');
    await page.getByRole('switch', { name: 'Goal Updates' }).click();
    if (await page.getByText('Travel to Japan ✈️: halfway there', { exact: true }).locator('visible=true').count()) fail('goal updates not hidden when switched off');
    else ok('Goal Updates switch hides goal updates');
    await page.getByRole('switch', { name: 'Goal Updates' }).click();
    await page.locator('[aria-label^="Travel to Japan"]').first().click();
    if (!(await heading(page, 'Goal Detail'))) fail('goal update did not open goal');
    else ok('goal update → Goal Detail');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/notifications?state=empty');
    await visible(page, 'Notification Settings');
    if (!(await visible(page, 'Log today’s expenses'))) fail('expense reminder missing with no spending today');
    else ok('expense reminder when nothing logged today');
    await ctx.close();
  }

  console.log('Functional: goals');
  {
    const { ctx, page } = await open('/goals?state=fresh');
    await visible(page, 'Completed');
    for (const t of ['Travel to Japan ✈️', 'New Laptop 💻', 'Emergency Fund 🛡️']) if (!(await visible(page, t))) fail(`goals active missing "${t}"`);
    await page.getByRole('tab', { name: 'Completed' }).click();
    if (!(await visible(page, 'No completed goals yet'))) fail('goals completed empty');
    else ok('goals active list and completed empty state');
    await page.getByRole('button', { name: 'New Goal' }).click();
    if (!(await heading(page, 'New Goal'))) fail('goals New Goal button');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/goals?state=stress');
    await visible(page, 'Completed');
    await page.getByRole('tab', { name: 'Completed' }).click();
    if (await page.getByText('No completed goals yet', { exact: true }).locator('visible=true').count()) fail('stress 140% goal not in Completed');
    else ok('goal over 100% listed under Completed');
    await ctx.close();
  }

  console.log('Functional: goal create, add, withdraw, edit, delete');
  {
    const { ctx, page } = await open('/new-goal?state=fresh');
    await visible(page, 'Create Goal');
    await page.getByRole('button', { name: 'Create Goal' }).click();
    if (!(await visible(page, 'Enter a goal name.')) || !(await visible(page, 'Enter a target greater than zero.'))) fail('new goal validation');
    else ok('new goal validation (name, target)');
    await page.getByRole('textbox', { name: 'Goal Name' }).fill('Bike');
    await page.getByRole('radio', { name: 'Car' }).click();
    await page.getByRole('textbox', { name: 'Target Amount' }).fill('300');
    await page.getByRole('textbox', { name: 'Already Saved' }).fill('50');
    await page.getByRole('button', { name: 'Create Goal' }).click();
    if (!(await heading(page, 'Goal Detail')) || !(await visible(page, 'Bike')) || !(await visible(page, '$50.00')) || !(await visible(page, 'of $300.00')) || !(await visible(page, '17%'))) fail('created goal detail');
    else ok('create goal → detail ($50.00 of $300.00, 17%)');
    await page.locator('[aria-label="Add Savings"]').first().click();
    await visible(page, 'Add to Goal');
    await page.getByRole('button', { name: 'Quick amount $100' }).click();
    await page.getByRole('button', { name: 'Add to Goal' }).click();
    if (!(await visible(page, '$150.00')) || !(await visible(page, '50%'))) fail('add savings did not update goal');
    else ok('add $100 → $150.00, 50%');
    await page.locator('[aria-label="Withdraw"]').first().click();
    await visible(page, 'Withdraw from Goal');
    await page.getByLabel('Amount', { exact: true }).locator('visible=true').last().fill('200');
    await page.getByRole('button', { name: 'Withdraw from Goal' }).click();
    if (!(await visible(page, 'You can withdraw at most $150.00.'))) fail('over-withdraw not rejected');
    await page.waitForTimeout(600); // Button ignores a repeat tap within 500 ms (double-tap guard).
    await page.getByLabel('Amount', { exact: true }).locator('visible=true').last().fill('25');
    await page.getByRole('button', { name: 'Withdraw from Goal' }).click();
    if (!(await visible(page, '$125.00')) || !(await visible(page, '-$25.00')) || !(await visible(page, '+$100.00'))) fail('withdraw did not update goal/activity');
    else ok('withdraw: over-limit rejected, $25 → $125.00, activity rows');
    await page.locator('[aria-label="Edit"]').first().click();
    await visible(page, 'Save Changes');
    await page.getByRole('textbox', { name: 'Target Amount' }).fill('500');
    await page.getByRole('button', { name: 'Save Changes' }).click();
    if (!(await visible(page, 'of $500.00')) || !(await visible(page, '25%'))) fail('edit goal target');
    else ok('edit goal target → of $500.00, 25%');
    await page.locator('[aria-label="Edit"]').first().click();
    await page.getByRole('button', { name: 'Delete Goal' }).click();
    await page.getByRole('button', { name: 'Delete Goal' }).last().click();
    if (!(await visible(page, 'My Savings Goals'))) fail('delete goal did not return to Savings');
    else if (await page.getByText('Bike', { exact: true }).locator('visible=true').count()) fail('deleted goal still listed');
    else ok('delete goal → back on Savings, goal gone');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/new-goal?state=fresh&lang=tr', { locale: 'tr-TR' });
    await visible(page, 'Hedef Oluştur');
    await page.getByRole('textbox', { name: 'Hedef Adı' }).fill('Bisiklet');
    await page.getByRole('textbox', { name: 'Hedef Tutar' }).fill('1.500,50');
    await page.getByRole('button', { name: 'Hedef Oluştur' }).click();
    if (!(await visible(page, 'Bisiklet')) || !(await visible(page, '₺1.500,50 hedefin'))) {
      if (!(await visible(page, 'Bisiklet')) || !(await page.getByText(/₺1\.500,50/).locator('visible=true').count())) fail('TR goal amount parsing');
      else ok('TR goal with 1.500,50');
    } else ok('TR goal with 1.500,50');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/savings-history?state=fresh');
    await visible(page, 'Contributions');
    if (!(await visible(page, '+$1,500.00')) || !(await page.getByText(/Emergency Fund/).locator('visible=true').count())) fail('savings history rows');
    await page.getByRole('tab', { name: 'Withdrawals' }).click();
    if (!(await visible(page, 'No savings activity yet'))) fail('withdrawals filter');
    else ok('savings history rows and Withdrawals filter');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/goal/nope?state=fresh');
    if (!(await visible(page, 'Goal not found'))) fail('goal not-found state');
    else ok('unknown goal → not found');
    await ctx.close();
  }

  console.log('Functional: profile and settings');
  {
    const { ctx, page } = await open('/profile?state=fresh&plus=free');
    await visible(page, 'Free Plan');
    await page.locator('[aria-label="Edit Profile"]').first().click();
    await visible(page, 'Name');
    await page.getByRole('textbox', { name: 'Name' }).fill('');
    await page.getByRole('button', { name: 'Save' }).click();
    if (!(await visible(page, 'Enter your name.'))) fail('empty name not rejected');
    await page.waitForTimeout(600); // Button ignores a repeat tap within 500 ms (double-tap guard).
    await page.getByRole('textbox', { name: 'Name' }).fill('Elif');
    await page.getByRole('textbox', { name: 'Bio' }).fill('Budgeting my dreams');
    await page.getByRole('button', { name: 'Save' }).click();
    if (!(await visible(page, 'Elif')) || !(await visible(page, 'Budgeting my dreams'))) fail('profile not updated');
    else ok('edit profile: empty name rejected, name + bio saved');
    await page.locator('[aria-label="Home"]').first().click();
    if (!(await page.getByText(/, Elif 👋$/).locator('visible=true').first().waitFor({ timeout: 3000 }).then(() => true, () => false))) fail('Home greeting not updated');
    else ok('Home greeting uses new name');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/settings/preferences?state=fresh');
    await visible(page, 'App Appearance');
    for (const t of ['Pink', 'English', 'USD ($)']) if (!(await visible(page, t))) fail(`preferences missing "${t}"`);
    await page.locator('[aria-label="Language, English"]').click();
    await page.getByRole('radio', { name: 'Türkçe' }).click();
    if (!(await visible(page, 'Uygulama Görünümü')) || !(await visible(page, 'Türkçe'))) fail('language switch to Turkish');
    else ok('Preferences: language switch EN → TR');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/settings/data?state=fresh');
    await visible(page, 'Export as CSV');
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), page.locator('[aria-label^="Export as CSV"]').click()]);
    const csv = dl ? fs.readFileSync(await dl.path(), 'utf8') : '';
    if (!csv.startsWith('Date,Type,Category,Amount,Currency,Note,Payment Method') || !csv.includes('Food & Drinks,4.90,USD,Coffee Shop,Card') || csv.trim().split('\n').length !== 15) fail('CSV export content');
    else ok('CSV export: header + 14 transactions');
    await page.locator('[aria-label^="Delete All Data"]').click();
    await page.getByRole('button', { name: 'Delete All Data' }).last().click();
    if (!(await visible(page, 'All data deleted.'))) fail('delete all data');
    await page.locator('[aria-label="Back"]').last().click();
    if (!(await visible(page, 'No transactions yet'))) fail('Home not empty after delete all');
    else ok('delete all data → Home empty');
    await ctx.close();
  }
  {
    const { ctx, page } = await open('/settings/help?state=fresh');
    await visible(page, 'About Miva');
    await page.getByRole('button', { name: 'Where is my data stored?' }).click();
    if (!(await visible(page, 'On this phone. If you sign in and have Miva Plus, a copy is also kept in your cloud backup.')) || !(await visible(page, 'Version 1.0.0'))) fail('help FAQ / version');
    else ok('help: FAQ expands, version shown');
    await ctx.close();
  }

  console.log('Onboarding: every step × languages (360 px)');
  {
    const ONB = {
      en: ['Get Started', 'Next', 'Your name', 'Continue', 'Set a monthly budget', 'Start Using Miva'],
      tr: ['Başlayalım', 'İleri', 'Adın', 'Devam', 'Aylık bütçeni belirle', 'Miva’yı Kullanmaya Başla'],
      es: ['Empezar', 'Siguiente', 'Tu nombre', 'Continuar', 'Fija un presupuesto mensual', 'Empezar a usar Miva'],
      pt: ['Começar', 'Próximo', 'Seu nome', 'Continuar', 'Defina um orçamento mensal', 'Começar a usar o Miva'],
      fr: ['Commencer', 'Suivant', 'Votre prénom', 'Continuer', 'Fixez un budget mensuel', 'Commencer avec Miva'],
      de: ['Los geht’s', 'Weiter', 'Dein Name', 'Weiter', 'Leg ein Monatsbudget fest', 'Miva jetzt nutzen'],
    };
    const LOC = { en: 'en-US', tr: 'tr-TR', es: 'es-ES', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE' };
    for (const [lang, [start, nextL, nameL, cont, budgetL, finishL]] of Object.entries(ONB)) {
      for (const w of lang === 'en' || lang === 'tr' ? [360, 390, 430] : [360]) {
        const { ctx, page } = await open(`/?state=onboarding&lang=${lang}`, { width: w, height: 760, locale: LOC[lang] });
        const btn = (name) => page.getByRole('button', { name, exact: true }).last();
        if (!(await btn(start).waitFor({ timeout: 5000 }).then(() => true, () => false))) { fail(`onboarding/${lang}/${w}: welcome did not render`); await ctx.close(); continue; }
        await snap(page, `onboarding-1-welcome-${lang}-${w}.png`);
        await btn(start).click();
        for (let k = 0; k < 3; k++) { await page.waitForTimeout(200); await snap(page, `onboarding-${k + 2}-slide-${lang}-${w}.png`); await btn(nextL).click(); }
        await page.getByLabel(nameL).waitFor({ timeout: 4000 }).catch(() => {});
        await page.getByLabel(nameL).fill('Ayşe Nur');
        await snap(page, `onboarding-5-name-${lang}-${w}.png`);
        await btn(cont).click();
        await page.getByLabel(budgetL).fill('2000');
        await snap(page, `onboarding-6-budget-${lang}-${w}.png`);
        await btn(cont).click();
        if (!(await btn(finishL).waitFor({ timeout: 4000 }).then(() => true, () => false))) fail(`onboarding/${lang}/${w}: done step missing`);
        await snap(page, `onboarding-7-done-${lang}-${w}.png`);
        await ctx.close();
      }
    }
  }
  console.log('Functional: onboarding');
  {
    const { ctx, page } = await open('/?state=onboarding');
    await visible(page, 'Get Started');
    // Language picker on the welcome page switches the whole flow.
    await page.locator('[aria-label="Language, English"]').click();
    await page.getByRole('radio', { name: 'Türkçe' }).click();
    if (!(await visible(page, 'Başlayalım'))) fail('onboarding: language picker');
    else ok('onboarding: language picker switches to Turkish');
    await page.locator('[aria-label="Dil, Türkçe"]').click();
    await page.getByRole('radio', { name: 'English' }).click();
    await page.getByRole('button', { name: 'Get Started' }).click();
    if (!(await visible(page, 'Track every expense'))) fail('onboarding: first slide');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    if (!(await visible(page, 'Track every expense'))) fail('onboarding: back button');
    await page.getByRole('button', { name: 'Skip' }).click();
    if (!(await visible(page, 'What should we call you?'))) fail('onboarding: skip goes to name');
    else ok('onboarding: slides, back and skip');
    await page.getByRole('button', { name: 'Continue' }).click();
    if (!(await visible(page, 'Enter your name.'))) fail('onboarding: empty name accepted');
    await page.waitForTimeout(600); // Button ignores a repeat tap within 500 ms (double-tap guard).
    await page.getByLabel('Your name').fill('  Ayşe  ');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    if (!(await visible(page, 'Enter a budget greater than zero.'))) fail('onboarding: empty budget accepted');
    else ok('onboarding: name and budget are required');
    await page.waitForTimeout(600); // Button ignores a repeat tap within 500 ms (double-tap guard).
    await page.getByLabel('Set a monthly budget').fill('3100');
    await page.getByRole('button', { name: 'Continue' }).click();
    const days = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const daily = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Math.floor(310000 / days) / 100);
    if (!(await visible(page, 'You’re all set, Ayşe!')) || !(await page.getByText(`Your daily limit is ${daily}.`, { exact: false }).first().isVisible().catch(() => false))) fail(`onboarding: done step (expected daily ${daily})`);
    else ok(`onboarding: done step shows name and daily limit ${daily}`);
    await page.getByRole('button', { name: 'Start Using Miva' }).click();
    if (!(await visible(page, 'Good morning, Ayşe 👋') || await visible(page, 'Good afternoon, Ayşe 👋') || await visible(page, 'Good evening, Ayşe 👋'))) fail('onboarding: Home greeting');
    if (!(await visible(page, 'No transactions yet')) || !(await visible(page, '$3,100.00'))) fail('onboarding: fresh start should be empty with the chosen budget');
    else ok('onboarding: fresh start → empty Home, budget $3,100.00');
    await ctx.close();
  }

  console.log('Functional: app passcode');
  {
    const { ctx, page } = await open('/settings/security?state=fresh');
    const type = async (pin) => { for (const d of pin) await page.getByRole('button', { name: d, exact: true }).last().click(); await page.waitForTimeout(250); };
    const gone = (text) => page.getByText(text, { exact: true }).waitFor({ state: 'hidden', timeout: 4000 }).then(() => true, () => false);
    await visible(page, 'App Passcode');
    if (await visible(page, 'Change Passcode')) fail('passcode: "Change Passcode" shown before a passcode exists');
    await page.getByRole('switch', { name: 'App Passcode' }).click();
    if (!(await visible(page, 'Create Passcode'))) fail('passcode: create screen did not open');
    await type('1234');
    if (!(await visible(page, 'Confirm Passcode'))) fail('passcode: confirm step missing');
    await type('1235');
    if (!(await visible(page, 'Passcodes did not match. Try again.'))) fail('passcode: mismatch not rejected');
    else ok('passcode: mismatching confirmation rejected');
    await type('1234');
    await type('1234');
    if (!(await visible(page, 'Change Passcode'))) fail('passcode: not turned on');
    else ok('passcode: created, Security shows "Change Passcode"');
    await page.reload();
    if (!(await visible(page, 'Enter Passcode'))) fail('passcode: lock screen not shown after reopening');
    await type('0000');
    if (!(await visible(page, 'Wrong passcode. 4 tries left.'))) fail('passcode: wrong code not rejected');
    else ok('passcode: wrong code rejected (4 tries left)');
    await type('1234');
    if (!(await gone('Enter Passcode'))) fail('passcode: right code did not unlock');
    else ok('passcode: lock screen on reopen, right code unlocks');
    await page.locator('[aria-label="Change Passcode"]').click();
    await type('9999');
    if (!(await visible(page, 'Wrong passcode. Try again.'))) fail('passcode: change accepted a wrong current code');
    await type('1234');
    await type('5678');
    await type('5678');
    await visible(page, 'Change Passcode');
    await page.reload();
    await visible(page, 'Enter Passcode');
    await type('5678');
    if (!(await gone('Enter Passcode'))) fail('passcode: changed code does not unlock');
    else ok('passcode: change needs the current code; new code unlocks');
    // Five wrong tries lock the keypad; "Forgot passcode?" deletes data and removes the passcode.
    await page.reload();
    await visible(page, 'Enter Passcode');
    for (let i = 0; i < 5; i++) await type('0000');
    if (!(await page.getByText(/^Too many tries\. Try again in \d+ s\.$/).first().waitFor({ timeout: 4000 }).then(() => true, () => false))) fail('passcode: no lockout after 5 wrong tries');
    else ok('passcode: 5 wrong tries → 30 s lockout');
    await page.getByRole('button', { name: 'Forgot passcode?' }).click();
    await page.getByRole('button', { name: 'Delete Data and Unlock' }).click();
    if (!(await gone('Reset Miva?'))) fail('passcode: reset did not unlock');
    await page.reload();
    await page.waitForTimeout(800);
    if (await page.getByText('Enter Passcode', { exact: true }).count()) fail('passcode: still locked after reset');
    else ok('passcode: forgot → data deleted, passcode removed');
    await ctx.close();
  }
  {
    // Turning it off needs the current code.
    const { ctx, page } = await open('/settings/security?state=fresh');
    const type = async (pin) => { for (const d of pin) await page.getByRole('button', { name: d, exact: true }).last().click(); await page.waitForTimeout(250); };
    await visible(page, 'App Passcode');
    await page.getByRole('switch', { name: 'App Passcode' }).click();
    await type('2468'); await type('2468');
    await visible(page, 'Change Passcode');
    await page.getByRole('switch', { name: 'App Passcode' }).click();
    if (!(await visible(page, 'Current Passcode'))) fail('passcode: turning off did not ask for the current code');
    await type('2468');
    await page.waitForTimeout(500);
    await page.reload();
    await page.waitForTimeout(800);
    if (await page.getByText('Enter Passcode', { exact: true }).count()) fail('passcode: still on after turning off');
    else ok('passcode: turned off with the current code');
    await snap(page, 'security-en-390.png');
    await ctx.close();
  }

  console.log('Functional: recurring, backup/restore, currency, PDF, quick save, 52 weeks, phone notifications');
  {
    // Normal (stored) mode seeded through localStorage, so every change is real.
    const now = new Date();
    const iso = (d) => d.toISOString();
    // Gym membership is dated from yesterday's day of month, so both copies are due at any hour (it failed at 06:55 with today 09:00).
    const day = new Date(now.getTime() - 86400000);
    const seed = {
      userName: 'Ada',
      memberSince: iso(new Date(now.getFullYear(), now.getMonth() - 3, 1)),
      budget: { monthlyMinor: 200000, currency: 'USD' },
      transactions: [
        { id: 'r1', kind: 'expense', category: 'health', amountMinor: 4000, currency: 'USD', date: iso(new Date(day.getFullYear(), day.getMonth() - 2, Math.min(day.getDate(), 28), 9)), note: 'Gym membership', recurring: true },
        { id: 'x1', kind: 'income', category: 'salary', amountMinor: 300000, currency: 'USD', date: iso(new Date(now.getFullYear(), now.getMonth(), 1, 9)) },
        { id: 'w1', kind: 'expense', category: 'food', amountMinor: 1500, currency: 'USD', date: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 20, 9)), note: 'Weekly groceries', recurring: true, repeat: 'weekly' },
        { id: 'y1', kind: 'expense', category: 'personal', amountMinor: 9900, currency: 'USD', date: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 400, 9)), note: 'Yearly app plan', recurring: true, repeat: 'yearly' },
      ],
      goals: [
        { id: 'g1', name: 'Bike', icon: 'gift', targetMinor: 50000, savedMinor: 10000, currency: 'USD', createdAt: iso(now) },
        { id: 'g2', name: 'Laptop', icon: 'laptop', targetMinor: 120000, savedMinor: 0, currency: 'USD', createdAt: iso(now) },
      ],
      contributions: [],
    };
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale, locale: 'en-US', acceptDownloads: true });
    await ctx.addInitScript((v) => { if (!localStorage.getItem('miva.finance.v1')) localStorage.setItem('miva.finance.v1', v); }, JSON.stringify(seed));
    const page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(`seeded: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`seeded: ${e.message}`));
    const go = async (url, wait) => { await page.goto(base + url); await visible(page, wait); };
    const tap = (sel) => page.locator(sel).locator('visible=true').first().click();

    // Recurring: an expense from two months ago is copied into each month since.
    // History lists this month; the stored data shows every copy.
    const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('miva.finance.v1')).transactions.filter((t) => t.note === 'Gym membership').map((t) => t.recurringFrom ?? 'original'));
    await go('/transactions', 'Gym membership • 9:00 AM');
    const gym = await stored();
    if (gym.length !== 3 || gym.filter((x) => x === 'r1').length !== 2) fail(`recurring: expected original + 2 copies, got ${JSON.stringify(gym)}`);
    else ok('recurring expense copied into the 2 months since (original + 2 copies stored)');
    await page.locator('[aria-label*="Gym membership"]').locator('visible=true').first().click();
    if (!(await visible(page, 'Added automatically (monthly)'))) fail('recurring copy label in detail');
    else ok('copy detail says "Added automatically (monthly)"');
    const copies = (note) => page.evaluate((n) => JSON.parse(localStorage.getItem('miva.finance.v1')).transactions.filter((t) => t.note === n).length, note);
    if ((await copies('Weekly groceries')) !== 3 || (await copies('Yearly app plan')) !== 2) fail(`weekly/yearly copies: ${await copies('Weekly groceries')} / ${await copies('Yearly app plan')}`);
    else ok('weekly repeat: 2 copies in 20 days; yearly repeat: 1 copy after 400 days');
    await page.reload();
    await go('/transactions', 'Gym membership • 9:00 AM');
    if ((await stored()).length !== 3) fail('recurring copies duplicated after reload');
    else ok('no duplicate copies after reload');
    await go('/add-expense', 'Recurring Expense');
    await page.getByRole('switch', { name: 'Recurring Expense' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Added again every month on the same day.'))) fail('recurring hint');
    await page.getByRole('tab', { name: 'Yearly' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Added again every year on the same date.'))) fail('yearly hint');
    else ok('recurring switch shows Weekly / Monthly / Yearly with the matching hint');

    // Quick Save on the Savings tab.
    await go('/savings', 'Quick Save');
    await snap(page, 'new-quick-save.png');
    await tap('[aria-label="To: Laptop"]');
    await tap('[aria-label="Quick amount $25"]');
    await page.getByRole('button', { name: 'Save $25.00' }).locator('visible=true').first().click();
    if (!(await visible(page, 'Added $25.00 to Laptop.'))) fail('quick save');
    else ok('Quick Save: $25 to Laptop');

    // 52-week challenge.
    await go('/challenges', '52-Week Challenge');
    await tap('[aria-label^="52-Week Challenge"]');
    await page.getByRole('button', { name: 'Start Challenge' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Week 1 of 52'))) fail('52 weeks: week label');
    await page.getByRole('button', { name: 'Add This Week’s Savings ($1.00)' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Done for this week. See you next week!')) || !(await visible(page, '$1.00 / $1,378.00'))) fail('52 weeks: check-in');
    else ok('52-week challenge: start, week 1 adds $1.00 of $1,378.00, once per week');
    await snap(page, 'new-challenge-52.png');

    // Monthly report PDF (web: print dialog from a hidden frame).
    await go('/report', 'Download PDF');
    await page.getByRole('button', { name: 'Download PDF' }).locator('visible=true').last().click();
    await page.waitForTimeout(500);
    const pdfFrame = page.frames().find((f) => f !== page.mainFrame());
    const pdfText = pdfFrame ? await pdfFrame.evaluate(() => document.body.innerText).catch(() => '') : '';
    if (!/Miva report/.test(pdfText) || !/Total Income/.test(pdfText)) fail('PDF report html');
    else ok('Download PDF builds the printable report');

    // Phone notifications are not available on web; the switch says so.
    await go('/notifications', 'Phone Notifications');
    await page.locator('[aria-label^="Reminder Time"]').locator('visible=true').first().click();
    await page.getByRole('radio', { name: '9:00 PM' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Expense reminder every day at 9:00 PM.'))) fail('reminder time');
    else ok('reminder time changed to 9:00 PM');
    await page.getByRole('switch', { name: 'Phone Notifications' }).locator('visible=true').last().click();
    if ((await page.getByText('Phone notifications work in the mobile app.', { exact: true }).locator('visible=true').count()) < 2) fail('push on web message');
    else ok('phone notifications switch on web explains it works in the app');

    // Backup → download a JSON file.
    await go('/settings/data', 'Back Up Data');
    await snap(page, 'new-data-backup.png');
    const [dl] = await Promise.all([page.waitForEvent('download'), tap('[aria-label^="Back Up Data"]')]);
    const backupText = fs.readFileSync(await dl.path(), 'utf8');
    const backup = JSON.parse(backupText);
    if (!/^miva-backup-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()) || backup.app !== 'miva' || backup.data.userName !== 'Ada') fail('backup file');
    else ok(`backup downloaded (${dl.suggestedFilename()})`);
    // Restore: a wrong file is refused, a real one asks first, then replaces the data.
    const pick = async (name, text) => {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap('[aria-label^="Restore from Backup"]')]);
      await chooser.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
    };
    await pick('notes.json', '{"hello":1}');
    if (!(await visible(page, 'This file is not a Miva backup.'))) fail('invalid backup accepted');
    else ok('restore refuses a file that is not a Miva backup');
    backup.data.userName = 'Restored';
    await pick('miva-backup.json', JSON.stringify(backup));
    if (!(await visible(page, 'Restore this backup?'))) fail('restore confirm sheet');
    await page.getByRole('button', { name: 'Restore' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Backup restored.'))) fail('restore');
    await go('/profile', 'Restored');
    if (!(await visible(page, 'Restored'))) fail('restored name not shown');
    else ok('restore asks first, then replaces the data (name "Restored")');

    // Currency: relabel everything after a confirmation.
    await go('/settings/preferences', 'Currency');
    await tap('[aria-label^="Currency"]');
    await page.getByRole('radio', { name: 'EUR (€)' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Change currency to EUR?'))) fail('currency confirm');
    await page.getByRole('button', { name: 'Change Currency' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Currency changed to EUR.'))) fail('currency change');
    await go('/', 'Recent Transactions');
    if (!(await page.getByText(/€/).locator('visible=true').first().waitFor({ timeout: 4000 }).then(() => true, () => false))) fail('amounts not in EUR after change');
    else ok('currency changed to EUR after confirmation; Home shows €');

    // Help: privacy policy link.
    await go('/settings/help', 'Privacy Policy');
    ok('Help shows the Privacy Policy link');
    await ctx.close();
  }

  console.log('Functional: Miva Plus (free plan, paywall, limits)');
  {
    for (const lang of ['en', 'tr', 'es', 'pt', 'fr', 'de']) {
      const { ctx, page } = await open(`/plus?state=fresh&plus=free&lang=${lang}`, { width: 360 });
      await page.waitForTimeout(600);
      await snap(page, `plus-free-${lang}-360.png`);
      await ctx.close();
    }
    const { ctx, page } = await open('/plus?state=fresh&plus=free');
    await heading(page, 'Miva Plus');
    if (!(await visible(page, '$29.99/year')) || !(await visible(page, '$2.50/month · 7-day free trial')) || !(await visible(page, 'Best value · Save 37%')) || !(await visible(page, '$3.99/month'))) fail('paywall prices');
    else ok('paywall: $3.99/month, $29.99/year ($2.50/month, save 37%, 7-day trial)');
    await page.getByRole('button', { name: 'Start Free Trial' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Purchases will open when Miva is on Google Play.'))) fail('paywall buy notice');
    else ok('buy button explains purchases open with the store release');
    await page.getByRole('radio', { name: /^Monthly/ }).locator('visible=true').last().click();
    if (!(await page.getByRole('button', { name: 'Subscribe' }).locator('visible=true').count())) fail('monthly plan button');
    await page.getByRole('button', { name: 'Turn On Plus (test build)' }).locator('visible=true').last().click();
    if (!(await visible(page, 'Miva Plus is active')) || !(await visible(page, 'Monthly plan'))) fail('test unlock');
    else ok('monthly selected → Subscribe; test build can turn Plus on');
    await snap(page, 'plus-active-en-390.png');
    await ctx.close();

    const locked = async (url, text, label) => {
      const o = await open(url);
      const okk = await visible(o.page, text);
      if (!okk) fail(`${label} not locked on free plan`);
      else ok(`${label} locked on free plan`);
      return o;
    };
    let o = await locked('/new-goal?state=fresh&plus=free', 'Free plan: up to 3 active goals', 'new goal (3 open goals)');
    await snap(o.page, 'plus-lock-goals-en-390.png');
    await o.page.getByRole('button', { name: 'See Miva Plus' }).locator('visible=true').last().click();
    if (!(await heading(o.page, 'Miva Plus'))) fail('lock → paywall');
    else ok('"See Miva Plus" opens the paywall');
    await o.ctx.close();
    o = await locked('/vault-form?state=fresh&plus=free', 'Free plan: up to 2 vaults', 'new vault (3 vaults)');
    await o.ctx.close();
    for (const path of ['/trends', '/comparisons', '/savings-rate', '/savings-stats']) {
      o = await locked(`${path}?state=fresh&plus=free`, 'A Miva Plus feature', path);
      await o.ctx.close();
    }
    o = await open('/new-goal?state=empty&plus=free');
    await o.page.waitForTimeout(1200);
    if (await o.page.getByText('Free plan: up to 3 active goals', { exact: true }).count()) fail('new goal locked with no goals');
    else ok('new goal stays free under the limit');
    await o.ctx.close();
    o = await open('/stats?state=fresh&plus=free');
    if (!(await o.page.locator('[aria-label="Trends, Plus"]').locator('visible=true').first().waitFor({ timeout: 4000 }).then(() => true, () => false))) fail('Plus badge on Trends');
    else ok('Stats shows the Plus tag on Trends');
    await o.ctx.close();
    o = await open('/settings/plan?state=fresh&plus=free');
    if (!(await visible(o.page, '$3.99/month · $29.99/year'))) fail('plan section prices');
    else ok('Plan & Subscription shows the Plus prices');
    await snap(o.page, 'plus-plan-en-390.png');
    await o.ctx.close();
  }

  console.log('Functional: persistence (normal mode, localStorage)');
  {
    const { ctx, page } = await open('/');
    // Fresh install: onboarding first (sample data path), then Home.
    if (!(await visible(page, 'Get Started'))) fail('first launch did not open onboarding');
    await page.getByRole('button', { name: 'Get Started' }).click();
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByLabel('Your name').fill('Sam');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByLabel('Set a monthly budget').fill('2000');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Explore with sample data' }).click();
    await visible(page, 'Recent Transactions');
    if (!(await page.getByText(/, Sam 👋$/).first().waitFor({ timeout: 4000 }).then(() => true, () => false))) fail('onboarding name not on Home');
    else ok('first launch: onboarding → sample data → Home greets "Sam"');
    await page.locator('[aria-label="Add Expense"]').click();
    await page.getByLabel('Amount', { exact: true }).locator('visible=true').last().fill('7');
    await page.getByLabel('Note').fill('Persist check');
    await page.getByRole('button', { name: 'Save Expense' }).click();
    await visible(page, 'Persist check');
    await page.reload();
    if (!(await visible(page, 'Persist check'))) fail('transaction lost after reload');
    else ok('transaction survives reload');
    await ctx.close();
  }

  await browser.close();
  server.close();
  errors.slice(0, 10).forEach((e) => fail(`console: ${e}`));
  console.log(failures.length ? `\n${failures.length} problem(s)` : '\nAll checks passed');
  process.exit(failures.length ? 1 : 0);
})();
