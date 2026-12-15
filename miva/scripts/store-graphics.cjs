/**
 * Play Store graphics from the web build (demo data only, no real finance data):
 *   store-graphics/<lang>/phone-1..6.png  1080 x 1920 phone screenshots with a caption
 *   store-graphics/<lang>/feature-graphic.png  1024 x 500
 *   store-graphics/icon-512.png  512 x 512 (from assets/icon.png)
 * Run: npm run export:web && npm run store:graphics   (Playwright from the global install)
 * Play wants a 32-bit icon: python3 -c "from PIL import Image as I; I.open('store-graphics/icon-512.png').convert('RGBA').save('store-graphics/icon-512.png')"
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const app = path.join(__dirname, '..');
const dist = path.join(app, 'dist');
const out = path.join(app, 'store-graphics');
// setContent pages cannot load file:// URLs, so fonts and images are inlined as data URLs.
const dataUrl = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString('base64')}`;
const fontUrl = (p) => dataUrl(path.join(app, 'node_modules', p), 'font/ttf');
const asset = (p) => dataUrl(path.join(app, 'assets', p), 'image/png');
const c = { bg: '#FCE7F0', brand: '#7A1F4F', strong: '#4A1238', muted: '#66536F', heart: '#F3679A', surface: '#FEF1F6' };
const heart = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${c.heart}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/></svg>`;

const screens = [
  ['/?state=fresh', { en: 'All your money at a glance', tr: 'Paranı tek bakışta gör', es: 'Tu dinero de un vistazo', 'pt-BR': 'Seu dinheiro em um só lugar', fr: "Votre argent en un coup d'œil", de: 'Dein Geld auf einen Blick' }],
  ['/add-expense?state=fresh', { en: 'Add an expense in seconds', tr: 'Harcamanı saniyeler içinde ekle', es: 'Añade un gasto en segundos', 'pt-BR': 'Adicione um gasto em segundos', fr: 'Ajoutez une dépense en quelques secondes', de: 'Ausgaben in Sekunden erfassen' }],
  ['/stats?state=fresh', { en: 'See where your money goes', tr: 'Paranın nereye gittiğini gör', es: 'Mira a dónde va tu dinero', 'pt-BR': 'Veja para onde vai seu dinheiro', fr: 'Voyez où va votre argent', de: 'Sieh, wohin dein Geld fließt' }],
  ['/budgets?state=fresh', { en: 'Stay on budget every month', tr: 'Her ay bütçende kal', es: 'Cumple tu presupuesto cada mes', 'pt-BR': 'Fique no orçamento todo mês', fr: 'Respectez votre budget chaque mois', de: 'Bleib jeden Monat im Budget' }],
  ['/savings?state=fresh', { en: 'Save for your dreams', tr: 'Hayallerin için biriktir', es: 'Ahorra para tus sueños', 'pt-BR': 'Economize para seus sonhos', fr: 'Épargnez pour vos rêves', de: 'Spare für deine Träume' }],
  ['/challenges?state=fresh', { en: 'Fun saving challenges', tr: 'Eğlenceli birikim görevleri', es: 'Retos de ahorro divertidos', 'pt-BR': 'Desafios de economia divertidos', fr: "Des défis d'épargne ludiques", de: 'Spar-Challenges mit Spaß' }],
];
// Same text as the app's welcome tagline (src/i18n, welcome.tagline).
const tagline = { en: 'Your finance buddy for a brighter life.', tr: 'Daha parlak bir yaşam için finans arkadaşın.', es: 'Tu compañero financiero para una vida más brillante.', 'pt-BR': 'Seu parceiro financeiro para uma vida mais leve.', fr: 'Votre compagnon financier pour une vie plus sereine.', de: 'Dein Finanz-Buddy für ein leichteres Leben.' };
const langs = Object.keys(tagline);

const fontsCss = `
@font-face { font-family: Figtree; font-weight: 700; src: url(${fontUrl('@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf')}); }
@font-face { font-family: Figtree; font-weight: 500; src: url(${fontUrl('@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf')}); }
@font-face { font-family: Logo; src: url(${fontUrl('@expo-google-fonts/dancing-script/700Bold/DancingScript_700Bold.ttf')}); }
body { margin: 0; }`;

(async () => {
  const server = http.createServer((req, res) => {
    let p = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dist, 'index.html');
    res.end(fs.readFileSync(p));
  });
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const compose = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
  fs.mkdirSync(out, { recursive: true });

  for (const lang of langs) {
    const dir = path.join(out, lang);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, locale: lang });
    const page = await ctx.newPage();
    for (const [i, [url, caption]] of screens.entries()) {
      await page.goto(`${base}${url}&lang=${lang}`);
      await page.waitForTimeout(2500);
      const shot = (await page.screenshot()).toString('base64');
      await compose.setViewportSize({ width: 1080, height: 1920 });
      await compose.setContent(`<style>${fontsCss}</style>
        <div style="width:1080px;height:1920px;background:${c.bg};display:flex;flex-direction:column;align-items:center;box-sizing:border-box;padding-top:110px">
          <div style="font:700 72px/1.15 Figtree;color:${c.strong};text-align:center;width:900px;height:200px;display:flex;align-items:center;justify-content:center">${caption[lang]}</div>
          <img src="data:image/png;base64,${shot}" style="margin-top:60px;width:780px;height:1520px;border-radius:56px;border:10px solid #fff;box-shadow:0 24px 60px rgba(176,71,122,.18)">
        </div>`);
      await compose.evaluate(() => document.fonts.ready);
      await compose.screenshot({ path: path.join(dir, `phone-${i + 1}.png`) });
    }
    await ctx.close();

    await compose.setViewportSize({ width: 1024, height: 500 });
    await compose.setContent(`<style>${fontsCss}</style>
      <div style="width:1024px;height:500px;background:${c.bg};display:flex;align-items:center;box-sizing:border-box;padding:0 40px 0 80px">
        <div style="flex:1">
          <div style="display:flex;align-items:center;gap:12px"><span style="font:120px/1.2 Logo;color:${c.brand}">Miva</span>${heart(64)}</div>
          <div style="font:500 36px/1.3 Figtree;color:${c.muted};max-width:500px;margin-top:8px">${tagline[lang]}</div>
        </div>
        <img src="${asset('mascots/cat-heart.png')}" style="height:400px">
      </div>`);
    await compose.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    await compose.screenshot({ path: path.join(dir, 'feature-graphic.png') });
    console.log('done', lang);
  }

  await compose.setViewportSize({ width: 512, height: 512 });
  await compose.setContent(`<style>body{margin:0}</style><img src="${asset('icon.png')}" style="width:512px;height:512px;display:block">`);
  await compose.evaluate(() => document.images[0].decode());
  await compose.screenshot({ path: path.join(out, 'icon-512.png'), omitBackground: true });
  await browser.close();
  server.close();
})();
