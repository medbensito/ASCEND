// Les points de l'audit Impeccable : nuit complète, focus visible, petit écran, grand texte, animations réduites, compteur sans honte
const { chromium, OUT, verifier, bilan, ouvrir, toucher, axe, deborde } = require('./commun');

const jour = (ouvert = true) => ({ energie: 'moyenne', ouvert, bonneNuit: false, choses: [
  { id: 'a', nom: 'Une heure sur mon projet', pas: 'Ouvrir le document', heure: null, mini: '', etat: null, reports: 0 },
  { id: 'b', nom: 'Séance de sport du soir', pas: 'Mettre ma tenue', heure: 1110, mini: '15 min de marche', etat: null, reports: 0 },
  { id: 'c', nom: 'Courses pour la semaine', pas: 'Écrire la liste', heure: null, mini: '', etat: null, reports: 0 }] });
const etat = (k, opts = {}) => ({ v: 1, depuis: k, prenom: 'Mehdi', jours: { [k]: jour(opts.ouvert !== false) }, pmo: { depuis: opts.depuis ?? Date.parse('2026-11-27T00:00:00'), victoires: opts.victoires ?? 31, meilleure: 19, ecarts: [] }, sos: [] });
const fondPage = p => p.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const luminance = rgb => { const [r, g, b] = rgb.match(/\d+/g).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };

(async () => {
  const b = await chromium.launch();

  // 1. Le soir, l'écart et les feuilles passent en encre ; la couleur du thème suit
  {
    const p = await ouvrir(b, '2026-12-09T22:30:00', etat('2026-12-09'));
    await toucher(p, '[data-a="onglet"][data-v="suivi"]');
    verifier(luminance(await fondPage(p)) < .05, 'le soir, Suivi est sombre', await fondPage(p));
    await toucher(p, '[data-a="ecart"]');
    verifier(luminance(await fondPage(p)) < .05, 'le soir, l\'écart est sombre', await fondPage(p));
    verifier(await p.evaluate(() => document.querySelector('meta[name="theme-color"]').content) === '#15143a', 'la couleur du thème suit le soir');
    await p.screenshot({ path: OUT + 'audit-ecart-soir.png' });
    verifier((await axe(p)).length === 0, 'écart du soir : accessibilité', await axe(p));
    await toucher(p, '[data-a="retour"]');
    await toucher(p, '[data-a="journee"]');
    const f = await p.evaluate(() => getComputedStyle(document.querySelector('#feuille')).backgroundColor);
    verifier(luminance(f) < .05, 'le soir, les feuilles sont sombres', f);
    verifier((await axe(p, '#feuille')).length === 0, 'feuille du soir : accessibilité', await axe(p, '#feuille'));
    await p.screenshot({ path: OUT + 'audit-feuille-soir.png' });
    verifier(p.errs.length === 0, 'soir : aucune erreur', p.errs);
    await p.context().close();
  }
  // Le jour, l'écart reste clair
  {
    const p = await ouvrir(b, '2026-12-09T10:00:00', etat('2026-12-09'));
    await toucher(p, '[data-a="onglet"][data-v="suivi"]'); await toucher(p, '[data-a="ecart"]');
    verifier(luminance(await fondPage(p)) > .8, 'le jour, l\'écart reste clair', await fondPage(p));
    await p.context().close();
  }

  // 2. Le contour de focus se voit sur la carte jaune
  {
    const p = await ouvrir(b, '2026-12-09T10:00:00', etat('2026-12-09'));
    await p.focus('[data-a="trop-dur"]');
    await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
    const o = await p.evaluate(() => { const a = document.activeElement; return { c: getComputedStyle(a).outlineColor, s: getComputedStyle(a).outlineStyle, f: getComputedStyle(a.closest('.carte-une')).backgroundColor }; });
    verifier(o.s === 'solid' && Math.abs(luminance(o.c) - luminance(o.f)) > .5, 'contour de focus visible sur la carte', o);
    await p.context().close();
  }

  // 3. Petit iPhone (375 × 667) et texte agrandi (+40 %) : rien ne déborde, la pile garde le nom
  for (const [nom, opts, css] of [['375', { vue: { width: 375, height: 667 } }, ''], ['grand-texte', {}, 'html{font-size:24px!important}']]) {
    const p = await ouvrir(b, '2026-12-09T10:00:00', etat('2026-12-09'), opts);
    if (css) await p.addStyleTag({ content: css });
    verifier((await deborde(p, '#ecran')).length === 0, `${nom} : Maintenant ne déborde pas`, await deborde(p, '#ecran'));
    const pile = await p.evaluate(() => { const q = document.querySelector('.pile-1 .quoi'); return q ? q.scrollWidth <= q.clientWidth + 1 || q.clientWidth > 150 : false; });
    verifier(pile, `${nom} : le nom garde de la place dans la pile`);
    await p.screenshot({ path: `${OUT}audit-${nom}-maintenant.png` });
    await toucher(p, '[data-a="onglet"][data-v="suivi"]'); await toucher(p, '[data-a="ecart"]');
    verifier((await deborde(p, '#ecran')).length === 0, `${nom} : l'écart ne déborde pas`, await deborde(p, '#ecran'));
    await p.screenshot({ path: `${OUT}audit-${nom}-ecart.png` });
    await toucher(p, '[data-a="retour"]');
    await toucher(p, '.o-sos'); await toucher(p, '[data-s="quoi"][data-v="pmo"]');
    verifier((await deborde(p, '#sos')).length === 0, `${nom} : le SOS ne déborde pas`, await deborde(p, '#sos'));
    await p.context().close();
  }

  // 4. Le matin : « C'est parti » visible au-dessus de la barre d'onglets
  {
    const p = await ouvrir(b, '2026-12-09T07:40:00', etat('2026-12-09', { ouvert: false }));
    const r = await p.evaluate(() => { const a = document.querySelector('[data-a="partir"]').getBoundingClientRect(), o = document.querySelector('#onglets').getBoundingClientRect(); return { bas: a.bottom, onglets: o.top, haut: a.top, h: innerHeight }; });
    verifier(r.bas <= r.onglets && r.haut >= 0, '« C\'est parti » au-dessus de la barre, sans défiler', r);
    await p.screenshot({ path: OUT + 'audit-matin.png' });
    await p.context().close();
  }

  // 5. Animations réduites : l'eau ne bouge plus, Inspire et Expire alternent toujours
  {
    const p = await ouvrir(b, '2026-12-09T10:00:00', etat('2026-12-09'));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await toucher(p, '.o-sos'); await toucher(p, '[data-s="quoi"][data-v="pmo"]'); await toucher(p, '[data-s="note"][data-v="6"]'); await toucher(p, '[data-s="vague"]');
    const anim = await p.evaluate(() => ({ eau: getComputedStyle(document.querySelector('.eau')).animationName, mot: getComputedStyle(document.querySelector('.souffle-mot .expire')).animationName }));
    verifier(anim.eau === 'none' && anim.mot === 'mot-b', 'animations réduites : eau fixe, mots qui alternent', anim);
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    const prop = await p.evaluate(() => getComputedStyle(document.querySelector('.eau')).animationName);
    verifier(prop === 'maree', 'la vague anime transform', prop);
    await p.context().close();
  }

  // 6. Compteur sans honte : après un écart, les victoires plutôt que « 0 jour »
  {
    const p = await ouvrir(b, '2026-12-09T10:00:00', etat('2026-12-09', { depuis: Date.parse('2026-12-09T08:00:00') }));
    const t = await p.textContent('.m-compteur');
    verifier(t.includes('31 victoires') && !t.includes('0 jour'), 'après un écart : les victoires en haut', t);
    // Un seul id par page, minuteur ouvert
    await toucher(p, '[data-a="commencer"]');
    const doublons = await p.evaluate(() => { const v = {}; document.querySelectorAll('[id]').forEach(e => { v[e.id] = (v[e.id] || 0) + 1; }); return Object.keys(v).filter(k => v[k] > 1); });
    verifier(doublons.length === 0, 'aucun id en double', doublons);
    verifier(p.errs.length === 0, 'aucune erreur', p.errs);
    await p.context().close();
  }
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
