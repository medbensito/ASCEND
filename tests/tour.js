// Tour de l'app : chaque écran s'ouvre sans erreur, sans débordement, et passe l'audit d'accessibilité
const { chromium, verifier, bilan, ouvrir, toucher, axe, deborde } = require('./commun');
const T0 = '2026-12-06T10:00:00+01:00';
const etat = {
  app: 'ascend', version: 1, vu: '2026-12-05', bilanVu: '2026-11-30', niveauFete: 99, depuis: '2026-10-01', points: 1200,
  elements: [
    { id: 'a', type: 'tache', titre: 'Muscu', cat: 'sport', date: '2026-12-06', debut: 1080, fin: 1140, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: 1 },
    { id: 'b', type: 'tache', titre: 'Rapport', cat: 'travail', date: '2026-12-06', debut: 540, fin: 660, rep: { freq: 'ouvres' }, exceptions: {}, faits: {}, objectif: null, creeLe: 1 },
    { id: 'c', type: 'evenement', titre: 'Dîner', cat: 'autre', date: '2026-12-07', debut: 1200, fin: 1290, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: 1 }],
  habitudes: [{ id: 'h', titre: 'Lire', cat: 'lecture', jours: [0, 1, 2, 3, 4, 5, 6], debut: '2026-11-01', fin: null, faits: { '2026-12-05': true } }],
  objectifs: [{ id: 'o', titre: 'Semi-marathon', cat: 'sport', echeance: '2027-04-01', etapes: [{ id: 'e', titre: '10 km', faitLe: null }], creeLe: 1 }],
  ascension: { vu: true, revenus: { '2026-11-23': 2000 }, cimes: [{ id: 'c1', pilier: 'forme', cible: 26, trimestre: '2026-T4', creeLe: 1 }, { id: 'c2', pilier: 'argent', cible: 20000, trimestre: '2027-T1', creeLe: 1 }] }
};
(async () => {
  const b = await chromium.launch();
  for (const largeur of [320, 390]) {
    const p = await ouvrir(b, T0, etat, { vue: { width: largeur, height: largeur === 320 ? 640 : 844 } });
    const etape = async (nom, faire, racine = '#ecran') => {
      try { await faire(); } catch (e) { verifier(false, `${largeur} ${nom} : ouverture`, e.message.split('\n')[0]); return; }
      const d = await deborde(p, racine); verifier(d.length === 0, `${largeur} ${nom} : pas de débordement`, d);
      const a = await axe(p, racine); verifier(a.length === 0, `${largeur} ${nom} : accessibilité`, a);
    };
    const fermer = async () => { await p.keyboard.press('Escape'); await p.clock.runFor(400); await p.waitForTimeout(100); };
    await etape('Accueil', async () => {});
    await etape('Agenda semaine', () => toucher(p, '[data-onglet="calendrier"]'));
    await etape('Agenda jour', () => toucher(p, '[data-vue-cal="jour"]'));
    await etape('Agenda mois', () => toucher(p, '[data-vue-cal="mois"]'));
    await etape('Ascension', () => toucher(p, '[data-onglet="objectifs"]'));
    await etape('Habitudes', () => toucher(p, '[data-vue-obj="habitudes"]'));
    await etape('Long terme', () => toucher(p, '[data-vue-obj="long"]'));
    await etape('Progrès', () => toucher(p, '[data-onglet="progression"]'));
    await etape('Feuille tâche', () => toucher(p, '.onglet-plus'), '#tache'); await fermer();
    await etape('Niveaux', () => toucher(p, '[data-onglet="accueil"]').then(() => toucher(p, '[data-action="niveaux"]')), '#niveaux'); await fermer();
    await etape('Bilan', () => toucher(p, '[data-onglet="progression"]').then(() => toucher(p, '[data-action="bilan-semaine"]')), '#bilan'); await fermer();
    await toucher(p, '[data-onglet="objectifs"]'); await toucher(p, '[data-vue-obj="ascension"]');
    await etape('Vision', () => toucher(p, '[data-action="vision"]'), '#asc'); await fermer();
    await etape('Objectif du trimestre', () => toucher(p, '[data-ouvrir-cime="c1"]'), '#asc'); await fermer();
    await etape('Nouvel objectif', () => toucher(p, '[data-action="nouvelle-cime"]'), '#asc'); await fermer();
    await etape('Mesures', () => toucher(p, '[data-action="mesures"]'), '#asc'); await fermer();
    verifier(p.errs.length === 0, `${largeur} : aucune erreur`, p.errs);
    await p.context().close();
  }
  // Téléphone couché
  const p = await ouvrir(b, T0, etat, { vue: { width: 844, height: 390 } });
  verifier(await p.locator('.pay').count() === 1 && p.errs.length === 0, 'Couché : calendrier sans erreur', p.errs);
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
