// Outils communs des tests ASCEND (iPhone simulé dans Chromium)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8778/index.html';
const OUT = __dirname + '/captures/';
require('fs').mkdirSync(OUT, { recursive: true });

let ok = 0, ko = 0;
function verifier(cond, nom, detail) {
  if (cond) { ok++; } else { ko++; console.log('ÉCHEC', nom, detail !== undefined ? '— ' + JSON.stringify(detail) : ''); }
}
function bilan() { console.log(`${ok} OK, ${ko} échec(s)`); return ko; }

const jour = (base, n) => { const d = new Date(base + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Ouvre l'app à une date donnée (heure de Paris) avec un état de départ
async function ouvrir(b, iso, etat, opts = {}) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], ...(opts.vue ? { viewport: opts.vue } : {}), ...(opts.ecran ? { screen: opts.ecran } : {}), timezoneId: 'Europe/Paris', locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.route('**/rappels.json', r => r.fulfill({ contentType: 'application/json', body: '{ "url": null }' }));
  const p = await ctx.newPage();
  // Les bords d'un vrai iPhone (encoche, barre d'accueil) et le mode « app de l'écran d'accueil »
  if (opts.bords || opts.app) {
    const s = await ctx.newCDPSession(p);
    if (opts.bords) await s.send('Emulation.setSafeAreaInsetsOverride', { insets: Object.assign({ top: 0, bottom: 0, left: 0, right: 0 }, opts.bords) });
  }
  if (opts.app) await ctx.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); window.__app = true; });
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  await p.clock.install({ time: new Date(iso) });
  await p.goto(URL);
  if (etat) await p.evaluate(s => { localStorage.clear(); localStorage.setItem('ascend-v1', JSON.stringify(s)); }, etat);
  else await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.clock.runFor(3500);
  await p.waitForTimeout(200);
  return p;
}
const etatApp = p => p.evaluate(() => JSON.parse(localStorage.getItem('ascend-v1')));
async function toucher(p, sel) { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); await p.clock.runFor(400); await p.waitForTimeout(150); }
async function axe(p, contexte) {
  await p.addScriptTag({ path: __dirname + '/node_modules/axe-core/axe.min.js' });
  const r = await p.evaluate(c => axe.run(c ? document.querySelector(c) : document, { runOnly: ['wcag2a', 'wcag2aa'] }), contexte || null);
  return r.violations.map(v => v.id + ' : ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | '));
}
// Débordements horizontaux dans l'écran ou une feuille ouverte
const deborde = (p, racine) => p.evaluate(r => {
  const R = document.querySelector(r), w = document.documentElement.clientWidth, out = [];
  if (!R) return ['racine absente'];
  const coupe = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible') { const r = a.getBoundingClientRect(); if (r.left >= -1 && r.right <= w + 1) return true; } } return false; };
  R.querySelectorAll('*').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && (b.right > w + 1 || b.left < -1) && getComputedStyle(e).position !== 'fixed' && !coupe(e)) out.push((e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ' ' + Math.round(b.left) + '→' + Math.round(b.right)); });
  return out.slice(0, 5);
}, racine);

module.exports = { chromium, URL, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour };
