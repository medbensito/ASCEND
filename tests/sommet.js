// Édition 39 : un niveau franchi, au sommet (nuit, ascension, drapeau, logo en constellation)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const J = '2026-12-07', cree = new Date('2026-12-05T09:00:00+01:00').getTime();
const etat = (points, fete, extra = {}) => Object.assign({ app: 'ascend', version: 1, onglet: 'accueil', points, niveauFete: fete, niveauMax: fete,
  elements: [{ id: 'a', type: 'tache', titre: 'Muscu', cat: 'sport', date: J, debut: 600, fin: 660, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }],
  habitudes: [], depuis: '2026-09-01', vu: '2026-12-06', bilanVu: J, meilleureSerie: 24,
  ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] } }, extra);
(async () => {
  const b = await chromium.launch();
  // 1. Cocher la tâche qui fait franchir 4 000 points : le sommet s'ouvre juste après
  let p = await ouvrir(b, J + 'T10:30:00+01:00', etat(3970, 5, { look: 'comete' }));
  verifier(await p.locator('#fete[open]').count() === 0, 'Pas de fête avant le seuil');
  await toucher(p, '[data-cocher="a|' + J + '"]');
  await p.clock.runFor(1700); await p.waitForTimeout(100);
  verifier(await p.locator('#fete[open] .sommet').count() === 1, 'Le sommet s\'ouvre après le gain');
  verifier(/Niveau 7 · sommet atteint/i.test(await p.locator('#fete .fe-sur').textContent()), 'Niveau 7', await p.locator('#fete .fe-sur').textContent());
  verifier(await p.locator('#fe-titre').textContent() === 'Constellation', 'Titre du niveau');
  verifier(/4 000 points/.test(await p.locator('#fe-texte').textContent()) && /Saphir/.test(await p.locator('#fe-texte').textContent()), 'Texte : seuil et look', await p.locator('#fe-texte').textContent());
  verifier(await p.locator('.som-constellation circle').count() === 6, 'Le logo en constellation (5 étoiles + le sommet)');
  verifier(await p.locator('.som-grimpeur animateMotion').count() === 1, 'Le grimpeur gravit la pente');
  verifier(/Porter le look Saphir/.test(await p.locator('#fete .bouton').textContent()) && /Garder Jade/.test(await p.locator('#fete .lien').textContent()), 'Porter ou garder son look');
  await p.waitForTimeout(3800);
  verifier(/^4 0[0-9]{2}$/.test(await p.locator('[data-compte]').textContent()), 'Les points ont monté jusqu\'au total', await p.locator('[data-compte]').textContent());
  await p.screenshot({ path: OUT + 'sommet.png' });
  verifier((await axe(p, '#fete')).length === 0, 'Accessibilité du sommet', await axe(p, '#fete'));
  verifier((await deborde(p, '#fete')).length === 0, 'Rien ne déborde', await deborde(p, '#fete'));
  await p.locator('#fete .bouton').click(); await p.clock.runFor(400);
  let s = await etatApp(p);
  verifier(await p.locator('#fete[open]').count() === 0 && s.niveauFete === 6 && s.look === null, 'Look porté, sommet fermé', { fete: s.niveauFete, look: s.look });
  verifier(p.errs.length === 0, 'Aucune erreur', p.errs);
  await p.context().close();
  // 2. Petit écran (iPhone SE) : le sommet tient, rien ne se chevauche
  p = await ouvrir(b, J + 'T10:30:00+01:00', etat(4010, 5), { vue: { width: 375, height: 667 } });
  verifier(await p.locator('#fete[open] .sommet').count() === 1, 'Ouverture de l\'app au-dessus du seuil : le sommet');
  await p.waitForTimeout(3800); await p.screenshot({ path: OUT + 'sommet-se.png' });
  const r = await p.evaluate(() => { const t = document.querySelector('.som-constellation').getBoundingClientRect(), c = document.querySelector('.som-bas').getBoundingClientRect(); return [t.bottom, c.top]; });
  verifier(r[0] < r[1], 'La constellation au-dessus des chiffres', r);
  verifier(/Continuer/.test(await p.locator('#fete .bouton').textContent()), 'Sans look gardé : Continuer');
  await p.context().close();
  // 3. Moins de mouvement : tout est là tout de suite
  const ctx = await b.newContext({ ...require('playwright').devices['iPhone 13'], reducedMotion: 'reduce', timezoneId: 'Europe/Paris', locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.route('**/rappels.json', r => r.fulfill({ contentType: 'application/json', body: '{ "url": null }' }));
  p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.clock.install({ time: new Date(J + 'T10:30:00+01:00') });
  await p.goto('http://localhost:8778/index.html'); await p.evaluate(s => localStorage.setItem('ascend-v1', JSON.stringify(s)), etat(4010, 5)); await p.reload(); await p.clock.runFor(3500);
  verifier(await p.locator('.sommet.doux').count() === 1 && await p.locator('.som-grimpeur animateMotion').count() === 0, 'Mouvement réduit : grimpeur déjà au sommet');
  verifier(/^4 010$/.test(await p.locator('[data-compte]').textContent()), 'Mouvement réduit : total affiché');
  verifier(p.errs.length === 0, 'Aucune erreur (mouvement réduit)', p.errs);
  await ctx.close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
