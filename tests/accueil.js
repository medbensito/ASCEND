// Édition 37 : l'accueil « Paysage » (panorama de la journée, lumière selon l'heure, itinéraire, habitudes en puces)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const J = '2026-12-07';                                   // un lundi
const cree = new Date('2026-12-05T09:00:00+01:00').getTime();
const el = (id, type, titre, cat, debut, fin, extra = {}) => Object.assign({ id, type, titre, cat, date: J, debut, fin, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }, extra);
function etat() {
  return {
    app: 'ascend', version: 1, onglet: 'accueil', points: 1240,
    elements: [
      el('a', 'tache', 'Réveil et étirements', 'sante', 7 * 60, 7 * 60 + 30),
      el('b', 'tache', 'Deep work — projet', 'travail', 9 * 60, 11 * 60),
      el('c', 'libre', 'Temps pour moi', null, 12 * 60 + 30, 13 * 60 + 30),
      el('d', 'tache', 'Appel client', 'travail', 15 * 60, 15 * 60 + 45),
      el('e', 'tache', 'Muscu', 'sport', 18 * 60, 19 * 60 + 15),
      el('f', 'evenement', 'Dîner avec Sara', null, 20 * 60 + 30, 22 * 60),
      el('g', 'tache', 'Lecture', 'lecture', 22 * 60 + 15, 22 * 60 + 45)
    ],
    habitudes: [
      { id: 'h1', titre: 'Pompes', cat: 'sport', jours: [0, 1, 2, 3, 4, 5, 6], debut: '2026-11-25', fin: null, faits: {} },
      { id: 'h2', titre: 'Méditer 10 min', cat: 'sante', jours: [0, 1, 2, 3, 4, 5, 6], debut: '2026-11-25', fin: null, faits: {} }
    ],
    ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] },
    depuis: '2026-09-01', vu: '2026-12-06', niveauFete: 99, niveauMax: 0, bilanVu: '2026-12-07'
  };
}
const heure = h => `${J}T${h}:00+01:00`;
async function cocher(p, cle) { await toucher(p, `[data-cocher="${cle}"]`); }

(async () => {
  const b = await chromium.launch();

  // 1. L'aube, 7 h 10 : rien de fait, la crête est plate jusqu'à maintenant, le reste en pointillés
  let p = await ouvrir(b, heure('07:10'), etat());
  verifier(await p.locator('.pano.lum-aube').count() === 1, 'Lumière de l\'aube à 7 h 10');
  verifier(await p.locator('.pano.premiere').count() === 1, 'Première ouverture : la crête se dessine');
  verifier(/^Bonjour, Mehdi\.$/.test(await p.locator('.pano-salut h1').innerText()), 'Salut du matin', await p.locator('.pano-salut h1').innerText());
  verifier(/LUNDI 7 DÉC · 07:10/.test(await p.locator('.pano-salut p').innerText()), 'Date et heure', await p.locator('.pano-salut p').innerText());
  verifier(/1 240 pts/.test(await p.locator('.pano-points').innerText()), 'Points en haut', await p.locator('.pano-points').innerText());
  verifier(/rien de gagné/.test(await p.locator('.pano').getAttribute('aria-label')), 'Description pour VoiceOver', await p.locator('.pano').getAttribute('aria-label'));
  verifier(await p.locator('.iti').count() === 7, 'Itinéraire : 7 étapes', await p.locator('.iti').count());
  verifier(await p.locator('.hab-puce').count() === 2, 'Deux habitudes en puces');
  verifier(/PTS POSSIBLES/.test(await p.locator('.acc-feuille .section-tete .note').innerText()), 'Points possibles', await p.locator('.acc-feuille .section-tete .note').innerText());
  await p.waitForTimeout(2600); await p.screenshot({ path: OUT + 'accueil-aube.png' });
  // Cocher : la crête monte, +N s'envole, les points montent, la case est cochée
  const avant = await p.locator('.pano-fait').getAttribute('d');
  await cocher(p, 'a|' + J);
  let s = await etatApp(p);
  verifier(s.elements[0].faits[J] === true, 'Tâche cochée depuis l\'itinéraire');
  verifier(await p.locator('.pano-plus').count() === 1, '« +N » s\'envole du grimpeur');
  verifier(await p.locator('.pano.premiere').count() === 0, 'Pas de nouveau tracé après la première fois');
  verifier(await p.locator('.pano-fait').getAttribute('d') !== avant, 'La crête a monté');
  verifier(/la crête est montée/.test(await p.locator('.pano').getAttribute('aria-label')), 'Description : points gagnés');
  // Habitude en puce
  await toucher(p, '.hab-puce >> nth=0');
  s = await etatApp(p);
  verifier(s.habitudes[0].faits[J] === true && s.habitudes[0].heures && s.habitudes[0].heures[J] === 7 * 60 + 10, 'Habitude faite, heure notée', s.habitudes[0]);
  verifier(await p.locator('.hab-puce.faite[aria-checked="true"]').count() === 1, 'Puce cochée');
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité de l\'accueil (aube)', await axe(p, '#ecran'));
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (390)', await deborde(p, '#ecran'));
  verifier(p.errs.length === 0, 'Aucune erreur (aube)', p.errs);
  await p.context().close();

  // 2. Le jour, 13 h 05 : deux tâches faites le matin, Temps pour moi en cours → la crête est montée
  p = await ouvrir(b, heure('13:05'), etat());
  await cocher(p, 'a|' + J); await cocher(p, 'b|' + J);
  await p.evaluate(() => location.reload()); await p.clock.runFor(3500); await p.waitForTimeout(200);
  verifier(await p.locator('.pano.lum-jour').count() === 1, 'Lumière du jour à 13 h');
  verifier(await p.locator('.pano-derive').count() === 2, 'Nuages qui dérivent');
  verifier(/^Bonjour/.test(await p.locator('.pano-salut h1').innerText()), 'Bonjour à 13 h');
  verifier(/15:00 · Appel client/.test(await p.locator('.pano-etiquette').innerText()), 'Prochaine étape au drapeau', await p.locator('.pano-etiquette').innerText());
  verifier(await p.locator('.iti.faite').count() === 2, 'Faites en bas de l\'itinéraire', await p.locator('.iti.faite').count());
  verifier((await p.locator('.iti .quoi b').allInnerTexts()).slice(-2).join() === 'Réveil et étirements,Deep work — projet', 'Ordre : à faire puis faites', await p.locator('.iti .quoi b').allInnerTexts());
  await p.waitForTimeout(2600); await p.screenshot({ path: OUT + 'accueil-jour.png' });
    verifier(await p.locator('.pano-segment').count() === 1 && await p.locator('.pano-segment').getAttribute('stroke') === '#2fd3c5', 'Temps pour moi en cours : segment turquoise');
  await p.locator('.hab-puces').scrollIntoViewIfNeeded(); await p.screenshot({ path: OUT + 'accueil-bas.png' });
  verifier(/Maintenant/i.test(await p.locator('.mnt').innerText()) && /Temps pour moi/.test(await p.locator('.mnt').innerText()), 'Carte Maintenant : Temps pour moi');
  verifier(p.errs.length === 0, 'Aucune erreur (jour)', p.errs);
  await p.context().close();
  // Démarrer une tâche : carte « En cours » et segment ambre
  p = await ouvrir(b, heure('14:40'), etat());
  verifier(await p.locator('.carte.derape').count() === 1, '14 h 40 : Réveil et Deep work en retard, la carte « Ta journée a dérapé » passe devant');
  await toucher(p, '[data-action="derape-plus-tard"]');
  verifier(await p.locator('[data-action="commencer"]').count() === 1, 'Après « Plus tard » : carte Ensuite avec Je commence');
  await toucher(p, '[data-action="commencer"]');
  verifier(await p.locator('[data-action="terminer"]').count() === 1, 'En cours : bouton Terminé');
  verifier(await p.locator('.pano-segment[stroke="#ffb547"]').count() === 1, 'Segment ambre sur la crête');
  await p.waitForTimeout(1500); await p.screenshot({ path: OUT + 'accueil-encours.png' });
  verifier(p.errs.length === 0, 'Aucune erreur (en cours)', p.errs);
  await p.context().close();

  // 3. Le crépuscule, 19 h : Bonsoir
  p = await ouvrir(b, heure('19:00'), etat());
  verifier(await p.locator('.pano.lum-crepuscule').count() === 1, 'Lumière du crépuscule à 19 h');
  verifier(/^Bonsoir, Mehdi\.$/.test(await p.locator('.pano-salut h1').innerText()), 'Bonsoir après 18 h');
  await p.waitForTimeout(2600); await p.screenshot({ path: OUT + 'accueil-crepuscule.png' });
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (crépuscule)', await axe(p, '#ecran'));
  await p.context().close();

  // 4. La nuit, 23 h : étoiles, lune
  p = await ouvrir(b, heure('23:00'), etat());
  verifier(await p.locator('.pano.lum-nuit').count() === 1, 'Nuit à 23 h');
  verifier(await p.locator('.pano-scintille').count() > 20, 'Étoiles');
  verifier(await p.locator('.pano-svg circle[fill="#ffffff"]').count() === 1, 'Seul « Temps pour moi » (payé) est marqué fait', await p.locator('.pano-svg circle[fill="#ffffff"]').count());
  await p.waitForTimeout(2600); await p.screenshot({ path: OUT + 'accueil-nuit.png' });
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (nuit)', await axe(p, '#ecran'));
  await p.context().close();

  // 5. Petit écran (320) et journée vide
  p = await ouvrir(b, heure('10:00'), etat(), { vue: { width: 320, height: 640 } });
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (320)', await deborde(p, '#ecran'));
  await p.waitForTimeout(2600); await p.screenshot({ path: OUT + 'accueil-320.png' });
  await p.context().close();
  const vide = etat(); vide.elements = []; vide.habitudes = [];
  p = await ouvrir(b, heure('10:00'), vide);
  verifier(await p.locator('.acc-feuille .carte.vide').count() === 1 && /JOURNÉE LIBRE/.test(await p.locator('.acc-feuille .section-tete .note').innerText()), 'Journée vide : invitation');
  verifier(p.errs.length === 0, 'Aucune erreur (vide)', p.errs);
  await p.screenshot({ path: OUT + 'accueil-vide.png' });
  await p.context().close();

  // 6. Moins de mouvement demandé : pas d'animation
  const ctx = await b.newContext({ ...require('playwright').devices['iPhone 13'], reducedMotion: 'reduce', timezoneId: 'Europe/Paris', locale: 'fr-FR', serviceWorkers: 'block' });
  await ctx.route('**/rappels.json', r => r.fulfill({ contentType: 'application/json', body: '{ "url": null }' }));
  p = await ctx.newPage(); await p.clock.install({ time: new Date(heure('13:00')) });
  await p.goto('http://localhost:8778/index.html'); await p.evaluate(s => localStorage.setItem('ascend-v1', JSON.stringify(s)), etat()); await p.reload(); await p.clock.runFor(3500);
  verifier(await p.locator('.pano-pouls').evaluate(e => getComputedStyle(e).animationName) === 'none', 'Mouvement réduit respecté');
  await ctx.close();

  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
