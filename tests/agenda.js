// Édition 38 : l'Agenda « Paysage » (ciel en tête, semaine en petites montagnes, sentier, courbes de niveau, replats)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const J = '2026-12-07', cree = new Date('2026-12-05T09:00:00+01:00').getTime();
const el = (id, type, titre, cat, debut, fin, extra = {}) => Object.assign({ id, type, titre, cat, date: J, debut, fin, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }, extra);
const etat = (vue = 'jour') => ({ app: 'ascend', version: 1, onglet: 'calendrier', vueCal: vue, points: 1240,
  elements: [el('a', 'tache', 'Réveil et étirements', 'sante', 420, 450, { faits: { [J]: true } }), el('b', 'tache', 'Deep work — projet', 'travail', 540, 660, { faits: { [J]: true } }),
    el('c', 'libre', 'Temps pour moi', null, 750, 810), el('d', 'tache', 'Appel client', 'travail', 900, 945), el('e', 'tache', 'Muscu', 'sport', 1080, 1155),
    el('f', 'evenement', 'Dîner avec Sara', null, 1230, 1320), el('g', 'tache', 'Lecture', 'lecture', 1335, 1365),
    el('m', 'tache', 'Gros chantier', 'travail', 480, 1080, { date: jour(J, 2) })],
  habitudes: [], depuis: '2026-09-01', vu: '2026-12-06', niveauFete: 99, niveauMax: 0, bilanVu: J,
  ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] } });
const heure = h => `${J}T${h}:00+01:00`;
(async () => {
  const b = await chromium.launch();
  // 1. Vue Jour, 14 h 20 : ciel du jour, semaine en montagnes, sentier, grimpeur, replat
  let p = await ouvrir(b, heure('14:20'), etat());
  verifier(await p.locator('.cal-entete.cal-ciel.lum-jour').count() === 1, 'Ciel du jour en tête de l\'Agenda');
  verifier(await p.locator('.cal-ciel .bande .jour-b').count() === 7, 'La semaine est dans le ciel (7 jours)');
  verifier(await p.locator('.jour-b .mont').count() === 7, 'Chaque jour est une montagne');
  verifier(await p.locator('.jour-b.lourd').count() === 1 && /mercredi 9/i.test(await p.locator('.jour-b.lourd').getAttribute('aria-label')), 'Journée chargée (mercredi) en orange', await p.locator('.jour-b.lourd').count());
  verifier(/10 h prévues, journée chargée/.test(await p.locator('.jour-b.lourd').getAttribute('aria-label')), 'Charge lue par VoiceOver', await p.locator('.jour-b.lourd').getAttribute('aria-label'));
  verifier(await p.locator('.sentier .s-fait').count() === 1 && await p.locator('.sentier .s-avenir').count() === 1, 'Sentier : fait et à venir');
  verifier(await p.locator('.sentier .grimpeur').count() === 1, 'Le grimpeur est à maintenant');
  verifier(await p.locator('.grille .courbes path').count() === 24, 'Courbes de niveau');
  verifier(/Replat · 2 h 15 libres/.test(await p.locator('.trou').first().innerText()), 'Replat', await p.locator('.trou').first().innerText());
  verifier(/Planifier ici/.test(await p.locator('.trou').first().innerText()), 'Planifier ici');
  verifier(!(await p.locator('.cal-jour > .fab').isVisible()), 'Pas de second + (celui de la barre suffit)');
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (390)', await deborde(p, '#ecran'));
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (jour)', await axe(p, '#ecran'));
  await p.waitForTimeout(1200); await p.screenshot({ path: OUT + 'agenda-jour.png' });
  // Toucher une montagne : on va à ce jour, plus de grimpeur
  await toucher(p, '.jour-b >> nth=2');
  verifier(/^Mercredi/.test(await p.locator('#jour-nom').innerText()), 'Toucher mercredi ouvre mercredi', await p.locator('#jour-nom').innerText());
  verifier(await p.locator('.sentier .grimpeur').count() === 0 && await p.locator('.sentier .s-fait').count() === 0, 'Un autre jour à venir : tout le sentier en pointillés');
  verifier(await p.locator('.jour-b[aria-pressed="true"] .mont').count() === 1, 'Mercredi est choisi');
  // Replat : planifier ici ouvre une nouvelle tâche à cette heure
  await toucher(p, '.jour-b >> nth=0');
  await toucher(p, '.trou');
  verifier(await p.locator('dialog[open]').count() === 1, 'Planifier ici ouvre la feuille d\'une nouvelle tâche');
  await p.keyboard.press('Escape'); await p.clock.runFor(400);
  verifier(await p.locator('.moment-g', { hasText: 'Soir' }).count() === 0, 'Pas de « Soir » sur Muscu à 18 h');
  verifier(p.errs.length === 0, 'Aucune erreur (jour)', p.errs);
  await p.context().close();

  // 2. Semaine et mois : le ciel aussi, sans la bande
  p = await ouvrir(b, heure('19:10'), etat('semaine'));
  verifier(await p.locator('.cal-ciel.lum-crepuscule').count() === 1 && await p.locator('.cal-ciel .bande').count() === 0, 'Semaine : ciel du crépuscule, sans bande');
  await p.waitForTimeout(800); await p.screenshot({ path: OUT + 'agenda-semaine.png' });
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (semaine, crépuscule)', await axe(p, '#ecran'));
  await toucher(p, '[data-vue-cal="mois"]');
  verifier(await p.locator('.cal-ciel').count() === 1 && await p.locator('.mois-grille').count() === 1, 'Mois sous le ciel');
  await p.screenshot({ path: OUT + 'agenda-mois.png' });
  verifier(p.errs.length === 0, 'Aucune erreur (semaine, mois)', p.errs);
  await p.context().close();

  // 3. La nuit, 23 h 10 : étoiles ; 320 px
  p = await ouvrir(b, heure('23:10'), etat(), { vue: { width: 320, height: 640 } });
  verifier(await p.locator('.cal-ciel.lum-nuit .ciel-etoiles circle').count() > 20, 'Nuit : étoiles dans le ciel de l\'Agenda');
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (320)', await deborde(p, '#ecran'));
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (nuit, 320)', await axe(p, '#ecran'));
  await p.waitForTimeout(900); await p.screenshot({ path: OUT + 'agenda-nuit-320.png' });
  await p.context().close();

  // 4. Téléphone couché : la vue couchée reste comme avant (pas de ciel)
  p = await ouvrir(b, heure('10:00'), etat(), { vue: { width: 844, height: 390 } });
  verifier(await p.locator('.pay').count() === 1 && await p.locator('.cal-ciel').count() === 0 && await p.locator('.sentier').count() === 0, 'Couché : vue paysage inchangée');
  verifier(p.errs.length === 0, 'Aucune erreur (couché)', p.errs);
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
