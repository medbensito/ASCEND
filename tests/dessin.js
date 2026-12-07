// Édition 45 : pincer pour zoomer, dessiner la durée du doigt, la bulle d'ajout sur place (vue Jour debout)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const J = '2026-12-07', cree = new Date('2026-12-05T09:00:00+01:00').getTime();
const el = (id, type, titre, cat, debut, fin, extra = {}) => Object.assign({ id, type, titre, cat, date: J, debut, fin, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }, extra);
const etat = () => ({ app: 'ascend', version: 1, onglet: 'calendrier', vueCal: 'jour', points: 1240,
  elements: [el('a', 'tache', 'Réveil et étirements', 'sante', 420, 450, { faits: { [J]: true } }), el('b', 'tache', 'Deep work — projet', 'travail', 540, 660),
    el('c', 'libre', 'Temps pour moi', null, 750, 810), el('d', 'tache', 'Appel client', 'travail', 900, 945),
    el('f', 'evenement', 'Dîner avec Sara', null, 1230, 1320), el('g', 'tache', 'Lecture', 'lecture', 1335, 1365)],
  habitudes: [], depuis: '2026-09-01', vu: '2026-12-06', niveauFete: 99, niveauMax: 0, bilanVu: J,
  ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] } });
const heure = h => `${J}T${h}:00+01:00`;
const boite = (p, sel) => p.locator(sel).first().boundingBox();
const hauteurH = p => p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--H')));
// La position à l'écran d'une minute de la journée (dans la grille)
async function yDe(p, m) { const c = await boite(p, '.colonnes'); return c.y + m / 60 * await hauteurH(p); }
async function pincer(p, s, mCentre, d0, d1) {
  const col = await boite(p, '.colonne'), cx = col.x + col.width / 2, cy = await yDe(p, mCentre);
  const tp = d => [{ x: cx, y: cy - d, id: 0 }, { x: cx, y: cy + d, id: 1 }];
  await s.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(d0) });
  for (let i = 1; i <= 8; i++) { await s.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(d0 + (d1 - d0) * i / 8) }); await p.clock.runFor(20); await p.waitForTimeout(16); }
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.clock.runFor(300); await p.waitForTimeout(80);
  return cy;
}
(async () => {
  const b = await chromium.launch();
  // 1. Toucher un vide : la bulle pour une heure, on écrit, on pose
  let p = await ouvrir(b, heure('14:20'), etat());
  const col = await boite(p, '.colonne');
  await p.touchscreen.tap(col.x + col.width / 2, await yDe(p, 16 * 60 + 40)); await p.clock.runFor(300); await p.waitForTimeout(80);
  verifier(await p.locator('.bulle').count() === 1 && await p.locator('.bloc.brouillon.trace').count() === 1, 'Toucher un creux : la bulle et le tracé');
  verifier(/16:30 – 17:30/.test(await p.locator('.bulle-puces').innerText()), 'Une heure, à la demi-heure', await p.locator('.bulle-puces').innerText());
  verifier(await p.evaluate(() => document.activeElement && document.activeElement.id === 'bulle-texte'), 'Le champ est prêt à écrire');
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (bulle)', await axe(p, '#ecran'));
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (bulle)', await deborde(p, '#ecran'));
  const bu = await boite(p, '.bulle'), tr = await boite(p, '.bloc.brouillon.trace'), vue = await boite(p, '.defile');
  verifier(bu.y >= vue.y - 1 && bu.y + bu.height <= vue.y + vue.height + 1 && (bu.y >= tr.y + tr.height - 1 || bu.y + bu.height <= tr.y + 1), 'La bulle est en vue, sans cacher le tracé');
  await p.locator('#bulle-texte').pressSequentially('Lire 45 min', { delay: 10 }); await p.clock.runFor(50);
  verifier(/Lecture/.test(await p.locator('.bp-cat').innerText()) && /16:30 – 17:15/.test(await p.locator('.bulle-puces').innerText()), 'Écris comme tu parles : Lecture, 45 min', await p.locator('.bulle-puces').innerText());
  verifier(/0 pt aujourd'hui/.test(await p.locator('.bulle-puces').innerText()), 'Ajoutée le jour même : 0 pt, dit franchement');
  verifier(Math.abs((await boite(p, '.bloc.brouillon.trace')).height - Math.max(20, 45 / 60 * await hauteurH(p))) < 2, 'Le tracé suit la durée écrite');
  await p.screenshot({ path: OUT + 'bulle.png' });
  await p.keyboard.press('Enter'); await p.clock.runFor(400);
  let e = (await etatApp(p)).elements.find(x => x.titre === 'Lire');
  verifier(e && e.type === 'tache' && e.cat === 'lecture' && e.debut === 990 && e.fin === 1035 && !e.flou, 'Entrée : « Lire » posée de 16 h 30 à 17 h 15, en Lecture', e);
  verifier(await p.locator('.bulle').count() === 0 && await p.locator('.bloc', { hasText: 'Lire' }).count() === 1, 'La bulle se ferme, la tâche est dans la journée');
  // Sans nom : la bulle le demande
  await p.touchscreen.tap(col.x + col.width / 2, await yDe(p, 19 * 60 + 40)); await p.clock.runFor(300);
  await toucher(p, '.bulle-poser');
  verifier(/Donne un nom/.test(await p.locator('#bulle-erreur').innerText()), 'Sans nom : « Donne un nom à la tâche. »');
  // Un rendez-vous : un événement
  await p.locator('#bulle-texte').fill('rdv banque'); await p.clock.runFor(50);
  verifier(/Événement/.test(await p.locator('.bp-cat').innerText()) && /Sans points/.test(await p.locator('.bulle-puces').innerText()), 'rdv → Événement, sans points');
  // Changer la catégorie à la main
  await p.locator('#bulle-texte').fill('Banque'); await p.clock.runFor(50);
  await toucher(p, '[data-bulle-cat]');
  verifier(await p.locator('dialog[open] [data-choix-cat]').count() > 3, 'Toucher la catégorie ouvre le choix');
  await toucher(p, 'dialog[open] [data-choix-cat="travail"]');
  verifier(/Travail/.test(await p.locator('.bp-cat').innerText()), 'La catégorie choisie garde la main');
  // Plus d'options : la feuille complète, déjà remplie
  await toucher(p, '[data-bulle-plus]');
  verifier(await p.locator('dialog[open]').count() === 1 && await p.locator('dialog[open] input[name="titre"]').inputValue() === 'Banque', 'Plus d\'options ouvre la feuille avec « Banque »');
  verifier(await p.locator('dialog[open] input[name="debut"]').inputValue() === '19:30', 'La feuille garde l\'heure de la bulle', await p.locator('dialog[open] input[name="debut"]').inputValue());
  await p.keyboard.press('Escape'); await p.clock.runFor(400);
  // Échap ferme la bulle
  await p.locator('#bulle-texte').focus(); await p.keyboard.press('Escape'); await p.clock.runFor(200);
  verifier(await p.locator('.bulle').count() === 0 && await p.locator('.bloc.brouillon').count() === 0, 'Échap ferme la bulle');
  verifier(p.errs.length === 0, 'Aucune erreur (bulle)', p.errs);
  await p.context().close();

  // 2. Dessiner la durée : glisser sur un creux, l'étiquette suit, la bulle s'ouvre au lâcher
  p = await ouvrir(b, heure('14:20'), etat());
  const c2 = await boite(p, '.colonne'), x = c2.x + 120;
  await p.mouse.move(x, await yDe(p, 18 * 60 + 2)); await p.mouse.down();
  for (let i = 1; i <= 8; i++) { await p.mouse.move(x, await yDe(p, 18 * 60 + 2 + 75 * i / 8)); await p.clock.runFor(16); }
  verifier(/18:00 → 19:15 · 1 h 15/.test(await p.locator('.trace-etiquette').innerText()), 'L\'étiquette suit : « 18:00 → 19:15 · 1 h 15 »', await p.locator('.trace-etiquette').innerText());
  const etq = await boite(p, '.trace-etiquette'), tr2 = await boite(p, '.bloc.brouillon.trace');
  verifier(etq.y + etq.height <= tr2.y + 1, 'L\'étiquette au-dessus du tracé, loin du doigt');
  await p.screenshot({ path: OUT + 'dessin.png' });
  await p.mouse.up(); await p.clock.runFor(400);
  verifier(await p.locator('.trace-etiquette').count() === 0 && await p.locator('.bulle').count() === 1 && /18:00 – 19:15/.test(await p.locator('.bulle-puces').innerText()), 'Au lâcher : la bulle, de 18:00 à 19:15');
  await p.locator('#bulle-texte').fill('Muscu');
  await toucher(p, '.bulle-poser');
  e = (await etatApp(p)).elements.find(x => x.titre === 'Muscu');
  verifier(e && e.cat === 'sport' && e.debut === 1080 && e.fin === 1155, 'Muscu posée, Sport, 18:00 – 19:15', e);
  verifier(p.errs.length === 0, 'Aucune erreur (dessin)', p.errs);
  await p.context().close();

  // 3. Pincer : la journée s'étire autour des doigts, puis revient
  p = await ouvrir(b, heure('14:20'), etat());
  const s = await p.context().newCDPSession(p);
  const H1 = await hauteurH(p);
  const cy = await pincer(p, s, 13 * 60, 30, 75);
  const H2 = await hauteurH(p);
  verifier(H2 > H1 * 2.2 && H2 < H1 * 2.8, 'Écarter les doigts : ×2,5', [H1, H2]);
  verifier(Math.abs(await yDe(p, 13 * 60) - cy) < 6, '13 h reste sous les doigts', [await yDe(p, 13 * 60), cy]);
  verifier(await p.locator('.grille.compacte').count() === 0 && await p.locator('.bloc .b-capsule i').count() > 0, 'Zoomé : les blocs détaillés reviennent');
  verifier(await p.locator('.zoom-ancre.actif .mini-carte').isVisible() && /^×2,5 · /.test(await p.locator('.zoom-repere').innerText()), 'Mini-carte et repère « ×2,5 · … »', await p.locator('.zoom-repere').innerText());
  verifier(await p.locator('.zoom-jour[aria-pressed="true"]').count() === 1, 'Le bouton dit « Journée » pour revenir');
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (pincé)', await axe(p, '#ecran'));
  await p.screenshot({ path: OUT + 'pince.png' });
  // Défiler met à jour le repère
  const avant = await p.locator('.zoom-repere').innerText();
  await p.locator('.defile').evaluate(d => { d.scrollTop += 200; }); await p.waitForTimeout(80);
  verifier(await p.locator('.zoom-repere').innerText() !== avant, 'Le repère suit le défilement');
  // Encore plus : pas au-delà de 96 px par heure
  await pincer(p, s, 15 * 60, 20, 140);
  verifier(Math.abs(await hauteurH(p) - 96) < .5, 'Au plus 96 px par heure', await hauteurH(p));
  // Resserrer : retour à la journée entière
  await pincer(p, s, 15 * 60, 140, 10);
  verifier(Math.abs(await hauteurH(p) - H1) < .5 && await p.locator('.grille.compacte').count() === 1 && await p.locator('.defile.ajuste').count() === 1, 'Resserrer : toute la journée revient');
  // Ordinateur : Ctrl + molette
  const c3 = await boite(p, '.colonne');
  await p.mouse.move(c3.x + 100, await yDe(p, 10 * 60));
  await p.keyboard.down('Control'); await p.mouse.wheel(0, -60); await p.keyboard.up('Control'); await p.waitForTimeout(80);
  verifier(await hauteurH(p) > H1 * 1.1, 'Ctrl + molette zoome aussi', await hauteurH(p));
  verifier(p.errs.length === 0, 'Aucune erreur (pincer)', p.errs);
  await p.context().close();

  // 4. 320 px : la bulle tient
  p = await ouvrir(b, heure('09:10'), etat(), { vue: { width: 320, height: 640 } });
  const c4 = await boite(p, '.colonne');
  await p.touchscreen.tap(c4.x + c4.width / 2, await yDe(p, 19 * 60 + 40)); await p.clock.runFor(300);
  await p.locator('#bulle-texte').fill('Appeler maman');
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (bulle, 320)', await deborde(p, '#ecran'));
  const bu4 = await boite(p, '.bulle'), v4 = await boite(p, '.defile');
  verifier(bu4.y >= v4.y - 1 && bu4.y + bu4.height <= v4.y + v4.height + 1, 'La bulle reste en vue (320)');
  await p.screenshot({ path: OUT + 'bulle-320.png' });
  verifier(p.errs.length === 0, 'Aucune erreur (320)', p.errs);
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
