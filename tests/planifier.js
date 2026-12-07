// Édition 43 : Planifier ma semaine
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const DIM = '2026-12-06', L = '2026-12-07', cree = new Date('2026-12-01T09:00:00+01:00').getTime();
const el = (id, type, titre, cat, date, debut, fin, extra = {}) => Object.assign({ id, type, titre, cat, date, debut, fin, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }, extra);
const CATS = [
  { id: 'sport', nom: 'Sport', icone: '🏋️', couleur: '#ff4d6d', points: 50, objectif: 2, active: true },
  { id: 'travail', nom: 'Travail', icone: '💼', couleur: '#ffb547', points: 30, objectif: 8, active: true },
  { id: 'lecture', nom: 'Lecture', icone: '📘', couleur: '#7b6cff', points: 20, objectif: 0, active: true },
  { id: 'social', nom: 'Social', icone: '👥', couleur: '#57c3ff', points: 20, objectif: 0, active: true },
  { id: 'sante', nom: 'Santé', icone: '❤️', couleur: '#ff5e7a', points: 40, objectif: 0, active: true },
  { id: 'autre', nom: 'Autre', icone: '✨', couleur: '#9aa0b2', points: 10, objectif: 0, active: true }];
function etat() {
  const passees = [];
  for (let i = 0; i < 16; i++) { const k = jour('2026-10-05', i * 4); passees.push(el('m' + i, 'tache', 'Muscu', 'sport', k, 1080, 1155, { faits: { [k]: true } })); }
  for (let i = 0; i < 4; i++) { const k = jour('2026-11-16', i * 2); passees.push(el('w' + i, 'tache', 'Deep work', 'travail', k, 540, 660, { faits: { [k]: true } })); }
  const sem = [el('s1', 'tache', 'Réunion équipe', 'travail', L, 600, 660), el('s2', 'tache', 'Appel client', 'travail', jour(L, 1), 900, 945),
    el('s3', 'evenement', 'Dîner avec Sara', null, jour(L, 1), 1230, 1320), el('s4', 'tache', 'Gros chantier', 'travail', jour(L, 2), 540, 1020),
    el('s5', 'evenement', 'Cours de piano', null, jour(L, 3), 1140, 1200), el('s6', 'tache', 'Réunion', 'travail', jour(L, 4), 840, 900), el('s7', 'evenement', 'Brunch', null, jour(L, 5), 660, 780)];
  return { app: 'ascend', version: 1, onglet: 'progression', points: 1240, categories: CATS, elements: passees.concat(sem), habitudes: [],
    priorites: { [L]: [{ id: 'p1', titre: 'Préparer le pitch' }] }, aCaser: [{ id: 'x1', titre: 'Appeler le comptable', cat: 'autre', duree: 30 }, { id: 'x2', titre: 'Ranger le garage', cat: 'autre', duree: 60 }],
    depuis: '2026-09-01', vu: DIM, niveauFete: 99, niveauMax: 0, bilanVu: '2026-11-30',
    ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: { '2026-11-30': Date.now() }, revenus: {}, cimes: [{ id: 'c1', pilier: 'forme', mesure: 'seances', cible: 26, trimestre: '2026-T4', titre: '', creeLe: cree }] } };
}
(async () => {
  const b = await chromium.launch();
  let p = await ouvrir(b, DIM + 'T19:00:00+01:00', etat());
  verifier(await p.locator('.pl-invite').count() === 1, 'Dimanche : l\'invitation « Planifier ma semaine » dans Ta journée');
  await toucher(p, '.pl-invite');
  verifier(await p.locator('#planifier[open]').count() === 1, 'Feuille ouverte');
  verifier(/Semaine du 7 au 13 décembre/.test(await p.locator('.pl-sur').innerText()), 'La semaine prochaine', await p.locator('.pl-sur').innerText());
  const besoins = await p.locator('.pl-besoin').allInnerTexts();
  verifier(besoins.length === 2 && /Muscu/.test(besoins[0]) && /Encore 10 séances en 4 semaines pour tenir 26/.test(besoins[0]) && /\n3\n/.test(besoins[0]), 'Sport : Muscu, 3 pour tenir l\'objectif du trimestre', besoins);
  verifier(/1 h 15/.test(besoins[0]) && /Soir/.test(besoins[0]), 'Durée et moment appris (1 h 15, le soir)', besoins[0]);
  verifier(/Deep work/.test(besoins[1]) && /\n4\n/.test(besoins[1]) && /2 h/.test(besoins[1]) && /Matin/.test(besoins[1]), 'Travail : Deep work, 4 blocs de 2 h le matin', besoins[1]);
  verifier((await p.locator('.pl-autre').allInnerTexts()).join('|').replace(/\s+/g, ' ').match(/Préparer le pitch.*Priorité.*Appeler le comptable.*À caser.*Ranger le garage/) !== null, 'Priorité et À caser', await p.locator('.pl-autre').allInnerTexts());
  verifier(/10 étapes/.test(await p.locator('.pl-resume').innerText()) && /14 h 15/.test(await p.locator('.pl-resume').innerText()), 'Résumé : 10 étapes, 14 h 15', await p.locator('.pl-resume').innerText());
  verifier((await axe(p, '#planifier')).length === 0, 'Accessibilité (1)', await axe(p, '#planifier'));
  await p.waitForTimeout(600); await p.screenshot({ path: OUT + 'planifier-1.png' });
  // Moins une séance, puis plus une
  await toucher(p, '[data-pl-moins="0"]');
  verifier(/9 étapes/.test(await p.locator('.pl-resume').innerText()), '− : 9 étapes');
  await toucher(p, '[data-pl-plus="0"]');
  // La proposition
  await toucher(p, '[data-pl="proposer"]');
  verifier(await p.locator('.pl-grille').count() === 1 && await p.locator('.pl-jour').count() === 7, 'Proposition : la semaine en 7 jours');
  const plan = await p.evaluate(() => { const P = document.querySelector('#planifier') && window.__planActuel ? window.__planActuel() : null; return P; });
  verifier(plan && plan.props.length === 10, '10 étapes placées', plan && plan.props.length);
  if (plan) {
    const sport = plan.props.filter(x => x.cat === 'sport'), jours = sport.map(x => x.k).sort();
    verifier(sport.length === 3 && sport.every(x => x.debut >= 1080 && x.fin <= 1320), 'Sport : 3 séances le soir', sport);
    verifier(jours.every((k, i) => i === 0 || (new Date(k) - new Date(jours[i - 1])) / 864e5 >= 2), 'Jamais deux jours de suite', jours);
    verifier(!plan.props.some(x => x.k === jour(L, 2)), 'Rien le mercredi (déjà 8 h)');
    const deep = plan.props.filter(x => x.titre === 'Deep work');
    verifier(deep.length === 4 && deep.every(x => x.debut >= 480 && x.fin <= 720 && x.fin - x.debut === 120) && new Set(deep.map(x => x.k)).size === 4, 'Deep work : 4 matins différents, 2 h', deep);
    verifier(plan.chevauchements === 0, 'Aucun chevauchement avec l\'agenda', plan.chevauchements);
    verifier(plan.auDessus === 0, 'Aucun jour au-dessus du plafond', plan.auDessus);
  }
  verifier(/Mercredi est déjà à 8 h, je n'y ajoute rien/.test(await p.locator('.pl-evite').first().innerText()), 'Ce que j\'ai évité', await p.locator('.pl-evite').first().innerText());
  verifier((await axe(p, '#planifier')).length === 0, 'Accessibilité (2)', await axe(p, '#planifier'));
  verifier((await deborde(p, '#planifier')).length === 0, 'Rien ne déborde (390)', await deborde(p, '#planifier'));
  await p.waitForTimeout(1200); await p.screenshot({ path: OUT + 'planifier-2.png' });
  // Écarter une étape, changer de jour
  const premier = await p.locator('.pl-prop-ligne [data-pl-coche]').first().getAttribute('data-pl-coche');
  await toucher(p, `[data-pl-coche="${premier}"]`);
  verifier(/Poser les 9 étapes/.test(await p.locator('[data-pl="poser"]').innerText()), 'Écarter : 9 étapes');
  await toucher(p, `[data-pl-jour="${jour(L, 4)}"]`);
  verifier(/^Vendredi 11 décembre/i.test(await p.locator('#pl-jour-titre').innerText()), 'Voir le vendredi', await p.locator('#pl-jour-titre').innerText());
  await p.locator('[data-pl="poser"]').click(); await p.clock.runFor(400);
  const s = await etatApp(p);
  const nouveaux = s.elements.filter(e => e.creeLe > cree && e.date >= L);
  verifier(nouveaux.length === 9, '9 étapes posées dans l\'agenda', nouveaux.length);
  verifier(s.aCaser.length <= 1 && s.semainePlanifiee === L, 'À caser vidé de ce qui est placé, semaine notée', { aCaser: s.aCaser, sp: s.semainePlanifiee });
  verifier(/étapes posées dans ton agenda/.test(await p.locator('#toast').innerText()), 'Message', await p.locator('#toast').innerText());
  verifier(await p.locator('.pl-invite').count() === 0, 'L\'invitation disparaît');
  verifier(p.errs.length === 0, 'Aucune erreur', p.errs);
  await p.context().close();

  // Dans l'Agenda : la semaine prochaine affichée porte l'invitation
  const e2 = etat(); e2.onglet = 'calendrier'; e2.vueCal = 'semaine';
  p = await ouvrir(b, DIM + 'T19:00:00+01:00', e2);
  verifier(await p.locator('.pl-invite').count() === 0, 'Agenda, semaine en cours : pas d\'invitation');
  await toucher(p, '[data-nav="1"]');
  verifier(await p.locator('.pl-invite').count() === 1, 'Agenda, semaine prochaine : l\'invitation');
  await p.context().close();

  // Petit écran
  p = await ouvrir(b, DIM + 'T19:00:00+01:00', etat(), { vue: { width: 320, height: 640 } });
  await toucher(p, '.pl-invite');
  verifier((await deborde(p, '#planifier')).length === 0, '320 : étape 1 sans débordement', await deborde(p, '#planifier'));
  await toucher(p, '[data-pl="proposer"]');
  verifier((await deborde(p, '#planifier')).length === 0, '320 : étape 2 sans débordement', await deborde(p, '#planifier'));
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
