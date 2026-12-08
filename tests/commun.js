// Outils communs des tests ARISE (iPhone simulé dans Chromium)
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8778/index.html';
const OUT = __dirname + '/captures/';
require('fs').mkdirSync(OUT, { recursive: true });

let ok = 0, ko = 0;
function verifier(cond, nom, detail) {
  if (cond) { ok++; } else { ko++; console.log('ÉCHEC', nom, detail !== undefined ? '— ' + JSON.stringify(detail) : ''); }
}
function bilan() { console.log(`${ok} OK, ${ko} échec(s)`); return ko; }

// L'iPhone Air de Mehdi : 420 × 912 (et l'écran de 390 × 844 des maquettes)
const AIR = { width: 420, height: 912 };

// Ouvre l'app à une date et une heure données (heure de Casablanca) avec un état de départ
async function ouvrir(b, iso, etat, opts = {}) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: opts.vue || AIR, timezoneId: 'Africa/Casablanca', locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.route('**/rappels.json', r => r.fulfill({ contentType: 'application/json', body: '{ "url": null }' }));
  const p = await ctx.newPage();
  if (opts.bords) { const s = await ctx.newCDPSession(p); await s.send('Emulation.setSafeAreaInsetsOverride', { insets: Object.assign({ top: 0, bottom: 0, left: 0, right: 0 }, opts.bords) }); }
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  await p.clock.install({ time: new Date(iso) });
  await p.goto(URL);
  await p.evaluate(s => { localStorage.clear(); if (s) localStorage.setItem('arise-v1', JSON.stringify(s)); }, etat || null);
  await p.reload();
  await p.waitForTimeout(300);
  return p;
}
const etatApp = p => p.evaluate(() => JSON.parse(localStorage.getItem('arise-v1')));
async function toucher(p, sel) { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); await p.waitForTimeout(250); }
async function axe(p, contexte) {
  await p.addScriptTag({ path: __dirname + '/node_modules/axe-core/axe.min.js' });
  const r = await p.evaluate(c => axe.run(c ? document.querySelector(c) : document, { runOnly: ['wcag2a', 'wcag2aa'] }), contexte || null);
  return r.violations.map(v => v.id + ' : ' + v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | '));
}
// Débordements horizontaux dans une racine
const deborde = (p, racine) => p.evaluate(r => {
  const R = document.querySelector(r), w = document.documentElement.clientWidth, out = [];
  if (!R) return ['racine absente'];
  R.querySelectorAll('*').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && (b.right > w + 1 || b.left < -1) && getComputedStyle(e).position !== 'fixed') out.push((typeof e.className === 'string' ? e.className : e.tagName) + ' ' + Math.round(b.left) + '→' + Math.round(b.right)); });
  return out.slice(0, 5);
}, racine);
// Deux éléments qui se chevauchent (le contenu ne doit pas passer sous la barre d'onglets)
const chevauche = (p, a, b) => p.evaluate(([a, b]) => {
  const A = document.querySelector(a), B = document.querySelector(b);
  if (!A || !B) return false;
  const r = A.getBoundingClientRect(), s = B.getBoundingClientRect();
  return r.bottom > s.top + 1 && r.top < s.bottom - 1 && r.right > s.left && r.left < s.right;
}, [a, b]);

module.exports = { chromium, URL, OUT, AIR, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, chevauche };
