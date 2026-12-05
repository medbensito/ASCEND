// Édition 36 : l'Ascension (vision, objectifs du trimestre, séances, revenus, point de la semaine, altitude)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[\u202f\u00a0]/g, ' ')); };
const T0 = '2026-12-06T10:00:00+01:00';          // un dimanche : jour du point
const NOV1 = new Date('2026-11-01T09:00:00+01:00').getTime();
const tache = (id, date, fait, extra = {}) => Object.assign({ id, type: 'tache', titre: 'Muscu', cat: 'sport', date, debut: 18 * 60, fin: 19 * 60, rep: null, exceptions: {}, faits: fait ? { [date]: true } : {}, objectif: null, creeLe: new Date(jour(date, -2) + 'T09:00:00').getTime() }, extra);
function etat(avecCimes = true) {
  const faites = ['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30', '2026-12-02'];
  return {
    app: 'ascend', version: 1, onglet: 'objectifs', vueObj: avecCimes ? 'ascension' : 'habitudes',
    elements: faites.map((k, i) => tache('s' + i, k, true)).concat([tache('auj', '2026-12-06', false, { titre: 'Course' })]),
    habitudes: [{ id: 'h1', titre: 'Pompes', cat: 'sport', jours: [0, 1, 2, 3, 4, 5, 6], debut: '2026-11-25', fin: null, faits: { '2026-11-28': true, '2026-11-29': true, '2026-12-01': true } }],
    ascension: avecCimes ? {
      vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {},
      revenus: { '2026-11-02': 2000, '2026-11-09': 1500, '2026-11-16': 0, '2026-11-23': 3000 },
      cimes: [{ id: 'c1', pilier: 'forme', mesure: 'seances', cible: 26, trimestre: '2026-T4', titre: '', creeLe: NOV1 },
              { id: 'c2', pilier: 'argent', mesure: 'revenus', cible: 24000, trimestre: '2026-T4', titre: 'Passer à 8 000 €/mois', creeLe: NOV1 }]
    } : null,
    depuis: '2026-09-01', vu: '2026-12-05', niveauFete: 99, niveauMax: 0, bilanVu: '2026-11-30'
  };
}
(async () => {
  const b = await chromium.launch();

  // 1. Données d'avant l'édition 36 : l'onglet s'appelle Ascension et s'ouvre sur l'Ascension, une seule fois
  let p = await ouvrir(b, T0, etat(false));
  verifier(await p.locator('[data-onglet="objectifs"]').innerText() === 'Ascension', 'Onglet « Ascension »', await p.locator('[data-onglet="objectifs"]').innerText());
  verifier(await p.locator('[data-vue-obj="ascension"][aria-pressed="true"]').count() === 1, 'Ouvre sur la vue Ascension (migration)');
  verifier(await p.locator('h1', { hasText: 'Ascension' }).count() === 1, 'Titre Ascension');
  verifier(/4e trimestre 2026 · jour 67 sur 92/i.test(await p.locator('.tete .sur-titre').innerText()), 'Sur-titre du trimestre', await p.locator('.tete .sur-titre').innerText());
  verifier(await p.locator('.asc-vide').count() === 1, 'Montagne vide : invitation');
  verifier(await p.locator('.point-tab').count() === 0, 'Pas de point attendu sans objectif');
  // Créer un objectif du trimestre
  await toucher(p, '[data-action="nouvelle-cime"]');
  verifier(await p.locator('#asc[open]').count() === 1, 'Feuille Nouvel objectif ouverte');
  verifier(/Séances visées/.test(await p.locator('#ac-cible-lib').textContent()), 'Libellé séances');
  const sugg = await p.locator('[data-as-sugg]').allInnerTexts();
  verifier(sugg.length >= 2 && +sugg[0] > 13, 'Suggestions de séances (déjà faites + rythme)', sugg);
  await p.locator('#ac-cible').fill('30');
  verifier(/Soit environ 2,3 par semaine/.test(await p.locator('#ac-regle').innerText()), 'Règle : rythme par semaine', await p.locator('#ac-regle').innerText());
  await p.locator('#asc .f-pied .bouton').tap(); await p.clock.runFor(400);
  let s = await etatApp(p);
  verifier(s.ascension.cimes.length === 1 && s.ascension.cimes[0].cible === 30 && s.ascension.cimes[0].trimestre === '2026-T4', 'Objectif enregistré', s.ascension.cimes);
  verifier(/13 \/ 30 séances/.test(await p.locator('.asc-cime').innerText()), 'Séances comptées : 10 tâches + 3 habitudes du trimestre', await p.locator('.asc-cime').innerText());
  verifier(await p.locator('.asc-montagne').count() === 1, 'La montagne apparaît');
  verifier(/^433/.test(await p.locator('.asc-alt b').innerText()), 'Altitude = 13/30 × 1 000 m', await p.locator('.asc-alt b').innerText());
  // Revenus : objectif Argent
  await toucher(p, '[data-action="nouvelle-cime"]');
  await toucher(p, '[data-as-pilier="argent"]');
  verifier(/Revenus visés sur le trimestre \(en €\)/.test(await p.locator('#ac-cible-lib').textContent()), 'Libellé revenus');
  await p.locator('#asc .f-pied .bouton').tap(); await p.clock.runFor(300);
  verifier(/montant visé/.test(await p.locator('#ac-erreur').innerText()), 'Cible vide refusée');
  await p.locator('#ac-cible').fill('12 000');
  verifier(/Soit 4 000 € par mois/.test(await p.locator('#ac-regle').innerText()), 'Règle : par mois', await p.locator('#ac-regle').innerText());
  await p.locator('#asc .f-pied .bouton').tap(); await p.clock.runFor(400);
  s = await etatApp(p);
  verifier(s.ascension.cimes.length === 2 && s.ascension.cimes[1].cible === 12000, 'Objectif revenus enregistré', s.ascension.cimes);
  verifier(p.errs.length === 0, 'Aucune erreur (1)', p.errs);
  await p.context().close();

  // 2. Le suivi en cours : séances, revenus, altitude, rythme, point du dimanche
  p = await ouvrir(b, T0, etat());
  verifier(await p.locator('.point-tab').count() === 1, 'Point sur l\'onglet Ascension (dimanche, point pas fait)');
  verifier(/point de la semaine/.test(await p.locator('[data-onglet="objectifs"]').getAttribute('aria-label')), 'Onglet annonce le point', await p.locator('[data-onglet="objectifs"]').getAttribute('aria-label'));
  await p.screenshot({ path: OUT + 'asc-haut.png' });
  const cimes = await p.locator('.asc-cime').allInnerTexts();
  verifier(/13 \/ 26 séances/.test(cimes[0]) && /En retard de 6 séances/.test(cimes[0]), 'Séances 13/26 au jour 67/92 : en retard de 6', cimes[0]);
  verifier(/6 500 € sur 24 000 €/.test(cimes[1]) && /En retard de 10 979 €/.test(cimes[1]), 'Revenus 6 500 / 24 000 : en retard de 10 979 €', cimes[1]);
  verifier(/^385/.test(await p.locator('.asc-alt b').innerText()), 'Altitude 385 m', await p.locator('.asc-alt b').innerText());
  verifier(/Sommet du trimestre · 1 000 m/.test(await p.locator('.asc-vise').innerText()), 'Sommet visé 1 000 m');
  const ms = await p.locator('.asc-mesure').allInnerTexts();
  verifier(/3 cette semaine · objectif 2/.test(ms[0]), 'Séances de la semaine : 3, objectif 2', ms[0]);
  verifier(/0 € en décembre/.test(ms[1]) && /objectif 8 000 €\/mois/.test(ms[1]), 'Revenus de décembre et objectif mensuel', ms[1]);
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (390 px)', await deborde(p, '#ecran'));
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité de la vue Ascension', await axe(p, '#ecran'));
  await p.evaluate(() => { document.querySelector('#ecran').scrollTop = 99999; }); await p.waitForTimeout(100);
  await p.screenshot({ path: OUT + 'asc-bas.png' });
  // Point de la semaine
  await toucher(p, '.asc-point');
  verifier(/Le point de la semaine/.test(await p.locator('#asc-titre').innerText()), 'Feuille du point');
  verifier(/Du 30 nov\. au 6 déc\./.test(await p.locator('#asc .f-corps .note').first().innerText()), 'Semaine du point', await p.locator('#asc .f-corps .note').first().innerText());
  verifier(/3 séances/.test(await p.locator('.asc-pt-bloc').first().innerText()) && /Objectif de 2 tenu/.test(await p.locator('.asc-pt-bloc').first().innerText()), 'Séances de la semaine dans le point');
  verifier((await axe(p, '#asc')).length === 0, 'Accessibilité du point', await axe(p, '#asc'));
  await p.screenshot({ path: OUT + 'asc-point.png' });
  await p.locator('#asc .f-pied .bouton').tap(); await p.clock.runFor(300);
  verifier(/même 0/.test(await p.locator('#ap-erreur').innerText()), 'Montant vide refusé');
  await p.locator('#ap-rev').fill('1 250,50');
  await p.locator('#asc .f-pied .bouton').tap(); await p.clock.runFor(300);
  s = await etatApp(p);
  verifier(s.ascension.revenus['2026-11-30'] === 1250.5 && s.ascension.faits['2026-11-30'] > 0, 'Revenus de la semaine enregistrés', s.ascension.revenus);
  const toast = await p.locator('#toast').innerText();
  verifier(/Point fait\. Altitude : 411 m/.test(toast), 'Annonce : altitude après le point', toast);
  verifier(await p.locator('.point-tab').count() === 0 && await p.locator('.asc-point').count() === 0, 'Le point disparaît une fois fait');
  verifier(/1 250,5 € en décembre/.test((await p.locator('.asc-mesure').allInnerTexts())[1]), 'Revenus de décembre mis à jour');
  // Vision
  await toucher(p, '[data-action="vision"]');
  await p.locator('#av-phrase').fill('Solide et libre.');
  await p.locator('#av-forme').fill('3 séances par semaine, 10 km en 50 min.');
  await p.locator('#asc .f-pied .bouton').tap(); await p.clock.runFor(300);
  const vis = await p.locator('.asc-vision').innerText();
  verifier(/Solide et libre/.test(vis) && /10 km/.test(vis) && !/Argent/.test(vis), 'Vision affichée (sans pilier vide)', vis);
  // Cocher une séance : l'écho du trimestre
  await toucher(p, '[data-onglet="accueil"]');
  await p.locator('[data-cocher="auj|2026-12-06"]').first().tap(); await p.clock.runFor(300);
  const t2 = await p.locator('#toast').innerText();
  verifier(/séance 14\/26 du trimestre/.test(t2), 'Écho : séance 14/26', t2);
  // Réglages : devise, catégories
  await toucher(p, '[data-onglet="objectifs"]');
  await toucher(p, '[data-action="mesures"]');
  verifier((await axe(p, '#asc')).length === 0, 'Accessibilité des réglages', await axe(p, '#asc'));
  await toucher(p, '[data-as-devise="DH"]');
  await p.locator('input[name="rev-2026-11-23"]').fill('3500');
  await p.locator('#asc .f-pied .bouton').tap(); await p.clock.runFor(300);
  s = await etatApp(p);
  verifier(s.ascension.devise === 'DH' && s.ascension.revenus['2026-11-23'] === 3500 && s.ascension.revenus['2026-11-02'] === 2000, 'Devise et correction enregistrées', s.ascension);
  verifier(/7 000 DH sur 24 000 DH|8 250,5 DH sur 24 000 DH/.test((await p.locator('.asc-cime').allInnerTexts())[1]), 'Montants en DH', (await p.locator('.asc-cime').allInnerTexts())[1]);
  // Feuille d'une tâche de sport : à quoi elle sert
  await p.evaluate(() => document.querySelector('[data-action="ajouter"]').click()); await p.clock.runFor(300);
  verifier(/Elle te fait monter : « 26 séances de sport »/.test(await p.locator('#t-regle').innerText()), 'Feuille de tâche : à quoi elle sert', await p.locator('#t-regle').innerText());
  verifier(p.errs.length === 0, 'Aucune erreur (2)', p.errs);
  await p.context().close();

  // 3. Petit écran (320 px) et mercredi : point de la semaine passée encore proposé ; jeudi, plus de rappel
  p = await ouvrir(b, '2026-12-09T09:00:00+01:00', Object.assign(etat(), { vu: '2026-12-08', bilanVu: '2026-12-07' }), { vue: { width: 320, height: 640 } });
  verifier(await p.locator('.asc-point').count() === 1, 'Mercredi : point de la semaine passée proposé');
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (320 px)', await deborde(p, '#ecran'));
  await toucher(p, '[data-ouvrir-cime="c2"]');
  verifier(/Objectif du trimestre/.test(await p.locator('#asc-titre').innerText()) && /%/.test(await p.locator('.asc-resume').innerText()), 'Ouvrir un objectif existant');
  verifier((await deborde(p, '#asc')).length === 0, 'Feuille sans débordement (320 px)', await deborde(p, '#asc'));
  await p.screenshot({ path: OUT + 'asc-320.png' });
  await p.context().close();
  p = await ouvrir(b, '2026-12-10T09:00:00+01:00', Object.assign(etat(), { vu: '2026-12-09', bilanVu: '2026-12-07' }));
  verifier(await p.locator('.asc-point').count() === 0 && await p.locator('[data-onglet="objectifs"] .point-tab').count() === 0, 'Jeudi : plus de rappel');
  // Les autres vues de l'onglet tiennent
  await toucher(p, '[data-vue-obj="habitudes"]');
  verifier(await p.locator('[data-action="nouvelle-habitude"]').count() === 1, 'Vue Habitudes');
  await toucher(p, '[data-vue-obj="long"]');
  verifier(await p.locator('[data-action="nouvel-objectif"]').count() === 1, 'Vue Long terme');
  verifier(p.errs.length === 0, 'Aucune erreur (3)', p.errs);
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
