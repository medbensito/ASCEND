// Édition 46 : le cadrage d'une app native sur l'iPhone Air de Mehdi (écran 420 × 912, îlot 68 px, barre d'accueil 34 px, app de l'écran d'accueil)
const { chromium, OUT, verifier, bilan, ouvrir, toucher, axe, deborde } = require('./commun');
const J = '2026-12-07', cree = new Date('2026-12-05T09:00:00+01:00').getTime();
const el = (id, type, titre, cat, debut, fin, extra = {}) => Object.assign({ id, type, titre, cat, date: J, debut, fin, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: cree }, extra);
const etat = (onglet = 'accueil') => ({ app: 'ascend', version: 1, onglet, vueCal: 'jour', points: 1240, profil: { prenom: 'Mehdi', initiales: 'MB' },
  elements: [el('a', 'tache', 'Réveil et étirements', 'sante', 420, 450, { faits: { [J]: true } }), el('b', 'tache', 'Deep work — projet', 'travail', 540, 660),
    el('c', 'libre', 'Temps pour moi', null, 750, 810), el('d', 'tache', 'Appel client', 'travail', 1000, 1045), el('e', 'tache', 'Muscu', 'sport', 1200, 1275),
    el('f', 'evenement', 'Dîner avec Sara', null, 1290, 1350), el('g', 'tache', 'Lecture', 'lecture', 1365, 1395)],
  habitudes: [], depuis: '2026-09-01', vu: '2026-12-06', niveauFete: 99, niveauMax: 0, bilanVu: J,
  ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] } });
const iphone = (h = 912) => ({ vue: { width: 420, height: h }, ecran: { width: 420, height: 912 }, bords: { top: 68, bottom: 34 }, app: true });
const boite = (p, sel) => p.locator(sel).first().boundingBox();
// La couleur d'un point de la capture (pour vérifier qu'aucune couture ne se voit)
async function pixel(p, x, y) {
  const png = (await p.screenshot({ clip: { x, y, width: 1, height: 1 }, scale: 'css' })).toString('base64');
  return p.evaluate(async src => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 1;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); return [...x.getImageData(0, 0, 1, 1).data.slice(0, 3)]; }, png);
}
const ecart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
(async () => {
  const b = await chromium.launch();
  // 1. iPhone, toute la hauteur : la bande sous l'heure, la barre d'onglets près du bas, le contenu dessous
  let p = await ouvrir(b, `${J}T16:20:00+01:00`, etat('progression'), iphone());
  const be = await boite(p, '#barre-etat');
  verifier(be && be.y === 0 && be.height === 68 && be.width === 420, 'Une bande fixe sous l\'heure, toute la largeur, 68 px', be);
  verifier(await p.evaluate(() => document.elementFromPoint(210, 4).id === 'barre-etat'), 'iOS la trouve en haut au centre (il ne floute plus)');
  verifier(await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#barre-etat')).backgroundColor.match(/[\d.]+/g); return c.length === 3 || +c[3] >= .75; }), 'Elle est opaque (75 % au moins)');
  verifier(ecart(await pixel(p, 300, 66), await pixel(p, 300, 70)) <= 3, 'Aucune couture entre la bande et le ciel de l\'écran');
  verifier(await p.evaluate(() => document.querySelector('meta[name="theme-color"]').content) === '#cfdcff', 'La couleur du thème suit le haut de l\'écran');
  const on = await boite(p, '#onglets');
  verifier(Math.abs(912 - (on.y + on.height) - 21) <= 1 && Math.abs(on.height - 62) <= 1, 'Barre d\'onglets à 21 px du bas, 62 px de haut (comme iOS)', on);
  const ec = await boite(p, '#ecran');
  verifier(Math.abs(ec.y + ec.height - 912) <= 1, 'Le contenu va jusqu\'en bas et passe sous la barre');
  await p.locator('#ecran').evaluate(e => e.scrollTop = e.scrollHeight); await p.waitForTimeout(500);
  const der = await p.locator('#ecran > *:not(script)').last().boundingBox();
  verifier(der.y + der.height <= on.y - 8, 'Tout en bas, le dernier bloc reste au-dessus de la barre', [der.y + der.height, on.y]);
  verifier(await p.evaluate(() => document.documentElement.classList.contains('defile-haut')) && /0\.96/.test(await p.evaluate(() => getComputedStyle(document.querySelector('#barre-etat')).backgroundColor)), 'En défilant, la bande devient claire (sans flou, qu\'iOS garde sa couleur)');
  verifier(await p.evaluate(() => getComputedStyle(document.querySelector('#barre-etat')).backdropFilter) === 'none', 'Pas de backdrop-filter sur la bande');
  await p.screenshot({ path: OUT + 'cadrage-progres-bas.png' });
  verifier((await axe(p, '#ecran')).length === 0, 'Accessibilité (Progrès)', await axe(p, '#ecran'));
  verifier(p.errs.length === 0, 'Aucune erreur (Progrès)', p.errs);
  await p.context().close();

  // 2. Accueil : la bande prend la couleur du ciel du panorama
  p = await ouvrir(b, `${J}T16:20:00+01:00`, etat('accueil'), iphone());
  verifier(ecart(await pixel(p, 150, 66), await pixel(p, 150, 70)) <= 3, 'Accueil : pas de couture avec le panorama');
  verifier((await boite(p, '.pano-haut')).y >= 68, 'L\'avatar et les points sous la bande, pas sous l\'heure');
  await p.screenshot({ path: OUT + 'cadrage-accueil.png' });
  verifier(p.errs.length === 0, 'Aucune erreur (Accueil)', p.errs);
  await p.context().close();

  // 3. Agenda Jour : toute la journée au-dessus de la barre d'onglets
  p = await ouvrir(b, `${J}T16:20:00+01:00`, etat('calendrier'), iphone());
  const lec = await boite(p, '.bloc:has-text("Lecture")'), on3 = await boite(p, '#onglets');
  verifier(lec.y + lec.height <= on3.y - 2, 'La dernière étape (22 h 15) reste au-dessus de la barre', [lec.y + lec.height, on3.y]);
  verifier((await boite(p, '#jour-nom')).y >= 68 + 8, 'Le titre sous la bande');
  verifier(ecart(await pixel(p, 300, 66), await pixel(p, 300, 70)) <= 3, 'Agenda : pas de couture sous la bande');
  await p.screenshot({ path: OUT + 'cadrage-agenda.png' });
  verifier(p.errs.length === 0, 'Aucune erreur (Agenda)', p.errs);
  await p.context().close();

  // 4. Le défaut d'iOS 27 (ce que montre l'iPhone Air de Mehdi) : la page s'arrête à 844 px sur un écran de 912 ;
  //    la barre d'onglets s'ancre en bas, pleine largeur, de la couleur exacte de la bande que l'iPhone peint dessous
  p = await ouvrir(b, `${J}T16:20:00+01:00`, etat('progression'), iphone(844));
  verifier(await p.evaluate(() => document.documentElement.classList.contains('ecran-court')), 'Page raccourcie détectée (844 sur 912)');
  const on4 = await boite(p, '#onglets');
  verifier(on4.y + on4.height === 844 && on4.x === 0 && on4.width === 420, 'Barre d\'onglets ancrée en bas, pleine largeur', on4);
  verifier(await p.evaluate(() => getComputedStyle(document.querySelector('#onglets')).backgroundColor) === 'rgb(246, 245, 249)', 'De la couleur du fond (#f6f5f9), comme la bande du bas');
  verifier(await p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor) === 'rgb(246, 245, 249)', 'Page raccourcie : le fond de la page reste #f6f5f9');
  await p.screenshot({ path: OUT + 'cadrage-court.png' });
  await p.context().close();

  // 4 bis. Après réinstallation, si l'iPhone pose la page sous sa barre d'état (bord du haut à 0, page de 844 commençant sous l'heure) :
  //        une bande de 8 px reste là pour iOS, le fond de la page prend la couleur du haut, la barre d'onglets flotte près du bas
  p = await ouvrir(b, `${J}T16:20:00+01:00`, etat('calendrier'), { vue: { width: 420, height: 844 }, ecran: { width: 420, height: 912 }, bords: { top: 0, bottom: 34 }, app: true });
  verifier(!(await p.evaluate(() => document.documentElement.classList.contains('ecran-court'))), 'Pas de page raccourcie (elle commence sous l\'heure)');
  const be4 = await boite(p, '#barre-etat');
  verifier(be4 && be4.height === 8 && await p.evaluate(() => document.elementFromPoint(210, 4).id === 'barre-etat'), 'Une bande de 8 px qu\'iOS trouve à 4 px du haut', be4);
  verifier(ecart(await pixel(p, 300, 6), await pixel(p, 300, 10)) <= 3, 'Sans couture');
  verifier(await p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor) === 'rgb(207, 220, 255)', 'Le fond de la page prend la couleur du haut (barre d\'état assortie)', await p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor));
  const on4b = await boite(p, '#onglets');
  verifier(Math.abs(844 - (on4b.y + on4b.height) - 21) <= 1, 'Barre d\'onglets en pilule, 21 px au-dessus du bas', on4b);
  await p.screenshot({ path: OUT + 'cadrage-reinstalle.png' });
  verifier(p.errs.length === 0, 'Aucune erreur (réinstallée)', p.errs);
  await p.context().close();

  // 5. Dans un navigateur (pas une app) : rien ne change en haut
  p = await ouvrir(b, `${J}T16:20:00+01:00`, etat('progression'), { vue: { width: 390, height: 664 } });
  verifier((await boite(p, '#barre-etat')) === null || (await boite(p, '#barre-etat')).height === 0, 'Navigateur : pas de bande');
  verifier(!(await p.evaluate(() => document.documentElement.classList.contains('app-ecran'))), 'Navigateur : pas en mode app');
  await p.context().close();

  // 6. 320 px avec les bords : rien ne déborde, une feuille s'ouvre sous l'heure
  p = await ouvrir(b, `${J}T16:20:00+01:00`, etat('accueil'), { vue: { width: 320, height: 568 }, bords: { top: 20, bottom: 0 }, app: true });
  verifier((await deborde(p, '#ecran')).length === 0, 'Rien ne déborde (320)', await deborde(p, '#ecran'));
  const on6 = await boite(p, '#onglets');
  verifier(Math.abs(568 - (on6.y + on6.height) - 10) <= 1, 'Sans barre d\'accueil : 10 px du bas', on6);
  await toucher(p, '.onglet-plus');
  const fh = await boite(p, 'dialog[open] .f-haut h2, dialog[open] h2');
  verifier(fh && fh.y >= 20, 'La feuille commence sous l\'heure', fh);
  verifier(p.errs.length === 0, 'Aucune erreur (320)', p.errs);
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
