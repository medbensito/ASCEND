// Éditions 44-45 : la vue Jour refaite (la journée entière d'un coup d'œil, bandes, blocs lisibles, chevauchements, zoom)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const J = '2026-12-07', cree = new Date('2026-12-05T09:00:00+01:00').getTime();
const el = (id, type, titre, cat, debut, fin, extra = {}) => Object.assign({ id, type, titre, cat, date: J, debut, fin, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }, extra);
const etat = (plus = []) => ({ app: 'ascend', version: 1, onglet: 'calendrier', vueCal: 'jour', points: 1240,
  elements: [el('a', 'tache', 'Réveil et étirements', 'sante', 420, 450, { faits: { [J]: true } }), el('b', 'tache', 'Deep work — projet', 'travail', 540, 660),
    el('b2', 'tache', 'Café avec Léo', 'social', 570, 600),
    el('c', 'libre', 'Temps pour moi', null, 750, 810), el('d', 'tache', 'Appel client', 'travail', 900, 945), el('e', 'tache', 'Muscu', 'sport', 1080, 1155),
    el('f', 'evenement', 'Dîner avec Sara', null, 1230, 1320), el('g', 'tache', 'Lecture', 'lecture', 1335, 1365),
    el('h', 'tache', 'Courses', 'autre', 540, 600, { flou: true, moment: 'aprem' }),
    el('i', 'evenement', 'Anniversaire de Nadia', null, 540, 600, { flou: true }),
    el('m', 'tache', 'Gros chantier', 'travail', 480, 1080, { date: jour(J, 2) }), ...plus],
  habitudes: [], depuis: '2026-09-01', vu: '2026-12-06', niveauFete: 99, niveauMax: 0, bilanVu: J,
  ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] } });
const heure = h => `${J}T${h}:00+01:00`;
const boite = (p, sel) => p.locator(sel).first().boundingBox();
const croise = (a, b) => a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1 && a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1;
(async () => {
  const b = await chromium.launch();
  // 1. 14 h 20 : toute la journée tient sur l'écran
  let p = await ouvrir(b, heure('14:20'), etat());
  verifier(await p.locator('.cal-entete.cal-compact').count() === 1 && await p.locator('.cal-ciel').count() === 0, 'En-tête compact (plus de grand ciel)');
  verifier(/^Lundi 7$/.test(await p.locator('#jour-nom').innerText()), 'Le jour en titre', await p.locator('#jour-nom').innerText());
  verifier(/8 h 30 prévues/.test(await p.locator('.cc-titre p').innerText()), 'Sa charge en sous-titre', await p.locator('.cc-titre p').innerText());
  verifier(await p.locator('.cal-compact .jour-b').count() === 7 && await p.locator('.jour-b .charge').count() === 7, 'La semaine en 7 pastilles avec leur charge');
  verifier(await p.locator('.jour-b.lourd').count() === 1 && /mercredi 9.*10 h prévues, journée chargée/i.test(await p.locator('.jour-b.lourd').getAttribute('aria-label')), 'Mercredi chargé, lu par VoiceOver');
  const vue = await boite(p, '.defile');
  const blocs = await p.locator('.colonnes .bloc').evaluateAll(l => l.map(e => { const r = e.getBoundingClientRect(); return { t: e.querySelector('b').innerText, x: r.x, y: r.y, width: r.width, height: r.height, c: e.className }; }));
  verifier(blocs.length === 8 && blocs.every(r => r.y >= vue.y - 1 && r.y + r.height <= vue.y + vue.height + 1), 'Toute la journée sur l\'écran, de 7 h à 23 h, sans défiler', blocs.filter(r => !(r.y >= vue.y - 1 && r.y + r.height <= vue.y + vue.height + 1)).map(r => r.t));
  verifier(await p.locator('.defile').evaluate(d => d.scrollHeight <= d.clientHeight + 1 || getComputedStyle(d).overflowY === 'hidden'), 'La grille ne défile pas');
  verifier(blocs.every(r => r.height >= 19.5), 'Même 30 min restent lisibles (≥ 20 px)', blocs.map(r => r.height));
  const seuls = blocs.filter(r => !/dedans/.test(r.c));
  verifier(seuls.every((r, i) => seuls.every((q, j) => i === j || !croise(r, q))), 'Aucun bloc n\'en cache un autre');
  verifier(await p.locator('.bloc.b-ligne', { hasText: 'Appel client' }).count() === 1 && /15:00/.test(await p.locator('.bloc', { hasText: 'Appel client' }).innerText()), 'Court : titre et heure sur une ligne');
  // Chevauchement : Café (9 h 30) dans Deep work (9 h – 11 h) se pose par-dessus, décalé à droite
  const deep = blocs.find(r => /Deep/.test(r.t)), cafe = blocs.find(r => /Café/.test(r.t));
  verifier(/dedans/.test(cafe.c) && /porte/.test(deep.c) && cafe.x > deep.x + deep.width * .4 && cafe.y > deep.y + 5, 'Café posé dans Deep work, à droite', [cafe, deep]);
  const titreDeep = await boite(p, '.bloc.porte .b-texte'), cocheDeep = await boite(p, '.bloc.porte .rond-coche');
  verifier(!croise(titreDeep, cafe) && !croise(cocheDeep, cafe), 'Le titre et la case de Deep work restent visibles');
  // Les bandes, et la tâche « cet après-midi » posée dans son creux
  verifier(await p.locator('.bande-moment').count() === 3, 'Matin, après-midi, soir en bandes');
  const bandeAprem = await boite(p, '.bande-moment.aprem'), courses = await boite(p, '.colonne > .flou-puce');
  verifier(courses && courses.y >= bandeAprem.y && courses.y + courses.height <= bandeAprem.y + bandeAprem.height, 'Courses flotte dans l\'après-midi');
  verifier(seuls.every(r => !croise(r, courses)), 'Courses ne cache aucun bloc');
  verifier(await p.locator('.jp-liste .flou-puce', { hasText: 'Anniversaire' }).count() === 1, 'L\'anniversaire (toute la journée) en puce en haut');
  verifier(await p.locator('.sentier, .courbes, .grimpeur, .grille .trou').count() === 0, 'Plus de sentier ni de courbes (ni replats en vue d\'ensemble)');
  verifier(!(await p.locator('.cal-jour > .fab').isVisible()), 'Pas de second + (celui de la barre suffit)');
  verifier(await p.locator('.jour-puces [data-action="chercher"]').isVisible(), 'La loupe reste à portée');
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (390)', await deborde(p, '#ecran'));
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (jour)', await axe(p, '#ecran'));
  await p.screenshot({ path: OUT + 'jour-ensemble.png' });
  // Cocher Courses depuis sa puce
  await toucher(p, '.colonne > .flou-puce .rond-coche');
  verifier((await etatApp(p)).elements.find(e => e.id === 'h').faits[J] === true, 'Cocher Courses dans sa bande');
  // Toucher un bloc l'ouvre
  await toucher(p, '.bloc:has-text("Muscu")');
  verifier(await p.locator('dialog[open]').count() === 1, 'Toucher Muscu ouvre sa feuille');
  await p.keyboard.press('Escape'); await p.clock.runFor(400);
  // Glisser Muscu d'une demi-heure plus tard, même en vue d'ensemble
  const mu = await boite(p, '.bloc:has-text("Muscu")'), hh = await p.evaluate(() => document.querySelector('.trait-h:nth-of-type(2)') ? 0 : 0);
  const unH = (await boite(p, '.bloc:has-text("Lecture")')).y - (await boite(p, '.bloc:has-text("Muscu")')).y;   // 18 h → 22 h 15 = 4,25 h
  await p.mouse.move(mu.x + mu.width / 2, mu.y + mu.height / 2); await p.mouse.down();
  for (let i = 1; i <= 6; i++) { await p.mouse.move(mu.x + mu.width / 2, mu.y + mu.height / 2 + unH / 4.25 * .5 * i / 6); await p.clock.runFor(30); }
  await p.mouse.up(); await p.clock.runFor(400);
  const muscu = (await etatApp(p)).elements.find(e => e.id === 'e');
  verifier(muscu.debut === 1110 && muscu.fin === 1185, 'Muscu glissé à 18 h 30', [muscu.debut, muscu.fin]);
  await p.screenshot({ path: OUT + 'jour-choisi.png' });
  await p.context().close();

  // 2. Zoom : les heures s'étirent, les blocs détaillés reviennent, les replats aussi
  p = await ouvrir(b, heure('14:20'), etat());
  await toucher(p, '.zoom-jour');
  verifier(await p.locator('.zoom-jour[aria-pressed="true"]').count() === 1 && /Journée/.test(await p.locator('.zoom-jour').innerText()), 'Zoom actif, bouton « Journée » pour revenir');
  const appel = await boite(p, '.bloc:has-text("Appel client")');
  verifier(appel.height > 60, 'Zoomé : 45 min font plus de 60 px', appel.height);
  verifier(await p.locator('.grille .trou').count() >= 1 && /de libre/.test(await p.locator('.grille .trou').first().innerText()), 'Zoomé : les creux d\'une heure se planifient');
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (zoom)', await axe(p, '#ecran'));
  await p.screenshot({ path: OUT + 'jour-zoom.png' });
  await toucher(p, '.grille .trou');
  verifier(await p.locator('.bulle').count() === 1 && /19:15 – 20:15/.test(await p.locator('.bulle-puces').innerText()), 'Planifier ici ouvre la bulle, sur place (édition 45)', await p.locator('.bulle-puces').innerText().catch(() => ''));
  await p.keyboard.press('Escape'); await p.clock.runFor(400);
  await toucher(p, '.zoom-jour');
  verifier(await p.locator('.grille.compacte').count() === 1, 'Retour à la journée entière');
  verifier(p.errs.length === 0, 'Aucune erreur (jour, zoom)', p.errs);
  await p.context().close();

  // 3. Une tâche à 5 h 30 : la journée s'élargit pour la montrer ; 320 px
  p = await ouvrir(b, heure('08:10'), etat([el('t', 'tache', 'Train', 'autre', 330, 390)]), { vue: { width: 320, height: 640 } });
  const vue3 = await boite(p, '.defile'), train = await boite(p, '.bloc:has-text("Train")'), lect = await boite(p, '.bloc:has-text("Lecture")');
  verifier(train.y >= vue3.y - 1 && lect.y + lect.height <= vue3.y + vue3.height + 1, 'De 5 h à 23 h, tout tient encore (320)');
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (320)', await deborde(p, '#ecran'));
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (320)', await axe(p, '#ecran'));
  await p.screenshot({ path: OUT + 'jour-320.png' });
  // Un autre jour : on y va depuis la pastille
  await toucher(p, '.jour-b >> nth=2');
  verifier(/^Mercredi 9/.test(await p.locator('#jour-nom').innerText()) && await p.locator('.cc-titre .lien').count() === 1, 'Mercredi, avec un lien « Aujourd\'hui »');
  verifier(await p.locator('.bloc:has-text("Gros chantier")').count() === 1, 'Le gros chantier de mercredi est là');
  verifier(p.errs.length === 0, 'Aucune erreur (320)', p.errs);
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
