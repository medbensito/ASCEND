// Édition 42 : Ma journée a dérapé, Recaser la suite (au mieux, tout décaler, alléger)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const J = '2026-12-07', D = '2026-12-08', cree = new Date('2026-12-05T09:00:00+01:00').getTime();
const el = (id, type, titre, cat, debut, fin, extra = {}) => Object.assign({ id, type, titre, cat, date: J, debut, fin, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }, extra);
const etat = () => ({ app: 'ascend', version: 1, onglet: 'accueil', points: 1240,
  elements: [el('a', 'tache', 'Réveil', 'sante', 420, 450, { faits: { [J]: true } }), el('b', 'tache', 'Deep work', 'travail', 540, 660), el('c', 'libre', 'Temps pour moi', null, 750, 810),
    el('d', 'tache', 'Appel client', 'travail', 840, 885), el('e', 'tache', 'Muscu', 'sport', 1080, 1155), el('f', 'evenement', 'Dîner avec Sara', null, 1230, 1320), el('g', 'tache', 'Lecture', 'lecture', 1335, 1365)],
  habitudes: [], depuis: '2026-09-01', vu: '2026-12-06', niveauFete: 99, niveauMax: 0, bilanVu: J,
  ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] } });
const lignes = p => p.locator('#recaser .rc-ligne').allInnerTexts().then(l => l.map(x => x.replace(/\s+/g, ' ').trim()));
(async () => {
  const b = await chromium.launch();
  // 1. Avant le retard : rien
  let p = await ouvrir(b, J + 'T10:30:00+01:00', etat());
  verifier(await p.locator('.carte.derape').count() === 0, '10 h 30 : Deep work pas encore fini selon l\'heure, Réveil fait : pas de carte', await p.locator('.carte.derape').count());
  await p.context().close();
  p = await ouvrir(b, J + 'T08:00:00+01:00', etat());
  verifier(await p.locator('.carte.derape').count() === 0, '8 h : rien en retard, pas de carte');
  await p.context().close();

  // 2. 15 h 10 : deux étapes en retard
  p = await ouvrir(b, J + 'T15:10:00+01:00', etat());
  verifier(await p.locator('.carte.derape').count() === 1 && /2 étapes en retard/.test(await p.locator('.carte.derape').innerText()), 'Carte « Ta journée a dérapé »', await p.locator('.acc-feuille').innerText().catch(() => ''));
  verifier(/« Deep work » et « Appel client » sont passées/.test(await p.locator('.carte.derape p').innerText()), 'Texte : les deux étapes', await p.locator('.carte.derape p').innerText());
  verifier(await p.locator('.pano-retard').count() === 2, 'Deux points orange qui battent sur la crête');
  verifier(await p.locator('.iti.retard').count() === 2 && /En retard de 6 h 10/.test(await p.locator('.iti.retard').first().innerText()), 'Itinéraire : en retard de…', await p.locator('.iti.retard').first().innerText());
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité de l\'accueil avec la carte', await axe(p, '#ecran'));
  await p.waitForTimeout(1500); await p.screenshot({ path: OUT + 'recaser-accueil.png' });
  // Au mieux
  await toucher(p, '[data-action="recaser"]');
  verifier(await p.locator('#recaser[open]').count() === 1, 'Feuille « Recaser la suite »');
  verifier(await p.locator('[data-rc-mode="mieux"][aria-checked="true"]').count() === 1, 'Au mieux par défaut');
  let l = await lignes(p);
  verifier(l.length === 2 && /Deep work 9 h → 15 h 30/.test(l[0]) && /Appel client 14 h → 19 h 15/.test(l[1]), 'Au mieux : tout tient aujourd\'hui (Deep work 15 h 30, Appel 19 h 15)', l);
  verifier(/Muscu 18 h, Dîner avec Sara 20 h 30 et Lecture 22 h 15 ne bougent pas/.test(await p.locator('.rc-reste').innerText()), 'Ce qui ne bouge pas', await p.locator('.rc-reste').innerText());
  verifier(/Valider les 2 changements/.test(await p.locator('[data-rc="valider"]').innerText()), 'Bouton : 2 changements');
  verifier((await axe(p, '#recaser')).length === 0, 'Accessibilité de la feuille', await axe(p, '#recaser'));
  verifier((await deborde(p, '#recaser')).length === 0, 'Rien ne déborde (390)', await deborde(p, '#recaser'));
  await p.waitForTimeout(1300); await p.screenshot({ path: OUT + 'recaser-mieux.png' });
  // Tout décaler
  await toucher(p, '[data-rc-mode="decaler"]');
  l = await lignes(p);
  verifier(l.length === 3 && /Deep work 9 h → 15 h 30/.test(l[0]) && /Appel client 14 h → 17 h 30/.test(l[1]) && /Muscu 18 h → 18 h 15/.test(l[2]), 'Tout décaler : dans l\'ordre', l);
  verifier(/pas une minute de pause de 15:30 à 19:30/.test(await p.locator('.rc-reste').innerText()) && await p.locator('.rc-reste.alerte').count() === 1, 'Alerte : pas de pause', await p.locator('.rc-reste').innerText());
  await p.waitForTimeout(1300); await p.screenshot({ path: OUT + 'recaser-decaler.png' });
  // Alléger
  await toucher(p, '[data-rc-mode="alleger"]');
  l = await lignes(p);
  verifier(l.length === 3 && /Deep work 9 h → À caser/.test(l[0]) && /Appel client 14 h → 15 h 30/.test(l[1]) && /Lecture 22 h 15 → Laisser partir/.test(l[2]), 'Alléger : à caser, 15 h 30, laisser partir', l);
  await p.waitForTimeout(1300); await p.screenshot({ path: OUT + 'recaser-alleger.png' });
  // Décocher un changement
  await toucher(p, '[data-rc-coche="rc2"]');
  verifier(await p.locator('.rc-ligne.off').count() === 1 && /Valider les 2 changements/.test(await p.locator('[data-rc="valider"]').innerText()), 'Décocher : un changement de moins');
  await p.locator('[data-rc="valider"]').click(); await p.clock.runFor(400);
  let s = await etatApp(p);
  const deep = s.elements.find(e => e.id === 'b'), appel = s.elements.find(e => e.id === 'd');
  verifier(!deep && s.aCaser.some(x => x.titre === 'Deep work' && x.duree === 120), 'Deep work mis à caser', s.aCaser);
  verifier(appel.date === J && appel.debut === 930 && appel.fin === 975, 'Appel client à 15 h 30', appel);
  verifier(!s.partis['g|' + J], 'Lecture gardée (décochée)');
  verifier(await p.locator('#recaser[open]').count() === 0 && await p.locator('.carte.derape').count() === 0, 'Feuille fermée, plus de carte');
  verifier(p.errs.length === 0, 'Aucune erreur', p.errs);
  await p.context().close();

  // 3. Plus tard dans l'après-midi (16 h 40), « Au mieux » : 2 h d'affilée ne tiennent plus, Deep work part demain à 9 h
  p = await ouvrir(b, J + 'T16:40:00+01:00', etat());
  await toucher(p, '[data-action="recaser"]');
  l = await lignes(p);
  verifier(l.length === 2 && /Deep work 9 h → Demain 9 h/.test(l[0]) && /Plus de place pour 2 h d'affilée/.test(l[0]) && /Appel client 14 h → 17 h/.test(l[1]), 'Au mieux à 16 h 40 : Deep work demain 9 h, Appel 17 h', l);
  await p.locator('[data-rc="valider"]').click(); await p.clock.runFor(400);
  s = await etatApp(p);
  const d2 = s.elements.find(e => e.id === 'b');
  verifier(d2.date === D && d2.debut === 540 && d2.reports === 1, 'Deep work demain 9 h (compté comme reporté)', d2);
  verifier(/Journée recasée : 2 changements/.test(await p.locator('#toast').innerText()), 'Message', await p.locator('#toast').innerText());
  await p.context().close();

  // 4. « Plus tard » : la carte s'efface, le bouton Recaser reste dans l'itinéraire, même après une réouverture
  p = await ouvrir(b, J + 'T15:10:00+01:00', etat());
  await toucher(p, '[data-action="derape-plus-tard"]');
  verifier(await p.locator('.carte.derape').count() === 0 && await p.locator('.iti-recaser').count() === 1, 'Plus tard : carte effacée, bouton dans l\'itinéraire');
  await p.evaluate(() => location.reload()); await p.clock.runFor(3500); await p.waitForTimeout(200);
  verifier(await p.locator('.carte.derape').count() === 0, 'Toujours effacée après réouverture');
  await toucher(p, '.iti-recaser');
  verifier(await p.locator('#recaser[open]').count() === 1, 'Le bouton de l\'itinéraire ouvre la feuille');
  verifier(p.errs.length === 0, 'Aucune erreur (plus tard)', p.errs);
  await p.context().close();

  // 5. Petit écran
  p = await ouvrir(b, J + 'T15:10:00+01:00', etat(), { vue: { width: 320, height: 640 } });
  verifier((await deborde(p, '#ecran')).length === 0, 'Accueil 320 : rien ne déborde', await deborde(p, '#ecran'));
  await toucher(p, '[data-action="recaser"]');
  verifier((await deborde(p, '#recaser')).length === 0, 'Feuille 320 : rien ne déborde', await deborde(p, '#recaser'));
  await p.screenshot({ path: OUT + 'recaser-320.png' });
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
