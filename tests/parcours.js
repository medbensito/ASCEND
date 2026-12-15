// Une journée complète d'ARISE : le matin, Maintenant, le minuteur, SOS, un écart, le suivi, le soir, la nuit, le lendemain
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, chevauche } = require('./commun');

(async () => {
  const b = await chromium.launch();
  for (const vue of [{ width: 420, height: 912 }, { width: 390, height: 844 }]) {
    const t = `${vue.width}`;
    const p = await ouvrir(b, '2026-12-09T07:40:00', null, { vue, bords: { top: 59, bottom: 34 } });
    const capture = async nom => p.screenshot({ path: `${OUT}${t}-${nom}.png` });
    const verifierEcran = async (nom, racine = '#ecran') => {
      verifier((await deborde(p, racine)).length === 0, `${t} ${nom} : rien ne déborde`, await deborde(p, racine));
      verifier((await axe(p)).length === 0, `${t} ${nom} : accessibilité`, await axe(p));
    };

    // Le matin : pas de liste, l'app la demande
    verifier(await p.locator('#ecran[data-ecran="matin"]').count() === 1, `${t} le matin s'ouvre d'abord`);
    verifier(await p.locator('[data-a="partir"]').isDisabled(), `${t} « C'est parti » attend une chose`);
    await capture('1-matin-vide');
    await verifierEcran('matin vide');
    const ajouter = async (nom, pas, heure, mini, duree) => {
      await p.fill('#c-nom', nom); await p.fill('#c-pas', pas);
      if (duree) await p.selectOption('#c-duree', String(duree));
      if (heure) await p.fill('#c-heure', heure);
      if (mini) await p.fill('#c-mini', mini);
      await toucher(p, '#m-ajout button[type="submit"]');
    };
    await toucher(p, '#m-ajout button[type="submit"]');
    verifier((await p.textContent('#m-erreur')).includes('nom'), `${t} une chose sans nom est refusée`);
    await ajouter('Une heure sur mon projet', 'Ouvrir le document et écrire trois lignes', null, null, 60);
    verifier((await p.textContent('.chose:nth-child(1) small')).startsWith('1 h'), `${t} la durée s'affiche au matin`, await p.textContent('.chose:nth-child(1) small'));
    await ajouter('Séance de sport', 'Mettre ma tenue', '18:30', '15 min de marche');
    await ajouter('Courses', 'Écrire la liste');
    await ajouter('Lire 20 minutes', '');   // sans premier pas : ça passe quand même
    verifier(await p.locator('.chose').count() === 4 && !(await p.textContent('#m-erreur')), `${t} une chose sans premier pas s'ajoute`);
    await p.check('input[name="energie"][value="haute"]');
    verifier(await p.locator('.chose').count() === 4, `${t} quatre choses dans la liste`);
    // Glisser : « Lire 20 minutes » tout en haut, puis retour en bas au clavier
    const glisser = async (sel, versSel) => {
      // un vrai glissement au doigt, comme sur l'iPhone
      await p.locator(sel).evaluate(e => e.closest('[data-glisser]').scrollIntoView({ block: 'center' }));
      const a = await p.locator(sel).boundingBox(), b = await p.locator(versSel).boundingBox();
      const cdp = await p.context().newCDPSession(p), x = a.x + a.width / 2, y0 = a.y + a.height / 2, y1 = b.y + b.height / 2 - 6, n = 10;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
      for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + (y1 - y0) * i / n }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach(); await p.waitForTimeout(250);
    };
    // un balayage au doigt vers la gauche, de dx pixels
    const balayer = async (sel, dx) => {
      const a = await p.locator(sel).boundingBox();
      const cdp = await p.context().newCDPSession(p), x0 = a.x + a.width * .6, y = a.y + a.height / 2, n = 10;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
      for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - dx * i / n, y }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach(); await p.waitForTimeout(400);
    };
    const nomsMatin = () => p.locator('.chose-quoi b').allTextContents();
    await glisser('.chose:nth-child(4) .poignee', '.chose:nth-child(1)');
    verifier((await nomsMatin())[0] === 'Lire 20 minutes', `${t} glisser une chose en haut`, await nomsMatin());
    await p.locator('.chose:nth-child(1) .poignee').focus();
    for (let i = 0; i < 3; i++) await p.keyboard.press('ArrowDown');
    verifier((await nomsMatin())[3] === 'Lire 20 minutes', `${t} les flèches la redescendent`, await nomsMatin());
    // Modifier au matin : toucher le nom ouvre la fiche remplie
    await toucher(p, '.chose:nth-child(4) .chose-quoi');
    verifier((await p.inputValue('#e-nom')) === 'Lire 20 minutes' && (await p.locator('#c-nom').count()) === 1, `${t} modifier : fiche remplie, sans doublon d'id`);
    await p.fill('#e-pas', 'Ouvrir le livre au marque-page');
    await p.selectOption('#e-duree', '20');
    await toucher(p, '#feuille button[type="submit"]');
    verifier((await p.textContent('.chose:nth-child(4) small')) === '20 min · Ouvrir le livre au marque-page', `${t} modifier : enregistré`, await p.textContent('.chose:nth-child(4) small'));
    await toucher(p, '.toast-annuler');
    verifier((await p.textContent('.chose:nth-child(4) small')) === '', `${t} modifier : Annuler remet comme avant`, await p.textContent('.chose:nth-child(4) small'));
    await capture('2-matin-liste');
    await verifierEcran('matin rempli');
    await toucher(p, '[data-a="partir"]');

    // Maintenant : la plus importante d'abord
    verifier(await p.locator('#ecran[data-ecran="maintenant"]').count() === 1, `${t} Maintenant après le matin`);
    verifier((await p.textContent('#m-titre')) === 'Une heure sur mon projet', `${t} la première chose en carte`, await p.textContent('#m-titre'));
    verifier((await p.textContent('.m-haut')).includes('0 sur 4'), `${t} l'avancement`, await p.textContent('.m-haut'));
    verifier(await p.locator('.pile-1').count() === 1 && await p.locator('.pile-2').count() === 1, `${t} la pile montre la suite`);
    verifier(!(await chevauche(p, '.m-liens', '#onglets')), `${t} la pile ne passe pas sous la barre d'onglets`);
    await capture('3-maintenant');
    await verifierEcran('Maintenant');
    // Une durée : le minuteur compte à rebours, puis dit que le temps prévu est passé
    verifier((await p.textContent('[data-a="commencer"]')).includes('1 h'), `${t} la durée sur Je m'y mets`);
    await toucher(p, '[data-a="commencer"]');
    verifier((await p.textContent('#mn-temps')) === '1:00:00' && (await p.textContent('#mn-duree')) === 'sur 1 h', `${t} minuteur : 1 h à rebours`, await p.textContent('#mn-temps'));
    await p.clock.runFor(10 * 60 * 1000);
    verifier((await p.textContent('#mn-temps')) === '50:00', `${t} minuteur : il reste 50 min`, await p.textContent('#mn-temps'));
    await capture('5b-minuteur-duree');
    await p.clock.runFor(51 * 60 * 1000);
    verifier((await p.textContent('#mn-temps')) === '+1:00' && (await p.textContent('#mn-duree')).includes('passé'), `${t} minuteur : temps prévu passé`, await p.textContent('#mn-temps'));
    await toucher(p, '#minuteur [data-m="arreter"]');
    verifier((await p.textContent('#m-titre')) === 'Une heure sur mon projet', `${t} arrêter ne coche pas`);

    // Trop dur : un plus petit pas
    await toucher(p, '[data-a="trop-dur"]');
    await toucher(p, '[data-f="idee"][data-i="3"]');
    await toucher(p, '#f-cadre button[type="submit"]');
    verifier((await p.textContent('.pas-texte')) === 'Ouvre-le, c\'est tout.', `${t} Trop dur change le premier pas`, await p.textContent('.pas-texte'));

    // Plus tard : la suite
    await toucher(p, '[data-a="plus-tard"]');
    verifier((await p.textContent('#m-titre')) === 'Courses', `${t} Plus tard passe à la suite`, await p.textContent('#m-titre'));
    // Pas d'énergie, sans version mini : on l'écrit
    await toucher(p, '[data-a="energie"]');
    await p.fill('#f-mini', 'Acheter le pain seulement');
    await capture('4-feuille-mini');
    await verifierEcran('feuille mini', '#feuille');
    await toucher(p, '#f-cadre button[type="submit"]');
    verifier((await p.textContent('.pas-tag')) === 'Version mini', `${t} la version mini s'affiche`);

    // Je m'y mets : le minuteur, puis « Fait en mini »
    await toucher(p, '[data-a="commencer"]');
    verifier(await p.locator('#minuteur[open]').count() === 1, `${t} le minuteur s'ouvre`);
    await p.clock.runFor(65000);
    verifier((await p.textContent('#mn-temps')) === '1:05', `${t} le minuteur compte`, await p.textContent('#mn-temps'));
    await capture('5-minuteur');
    await toucher(p, '[data-m="fait"]');
    let e = await etatApp(p);
    verifier(e.jours['2026-12-09'].choses.find(c => c.nom === 'Courses').etat === 'mini', `${t} faite en version mini`);
    verifier((await p.textContent('.m-haut')).includes('1 sur 4'), `${t} l'avancement suit`);

    // La journée en feuille
    await toucher(p, '[data-a="journee"]');
    await capture('6-journee');
    await verifierEcran('journée', '#feuille');
    const nomsJ = () => p.locator('.journee .quoi b').allTextContents();
    verifier(await p.locator('.journee .poignee').count() === 2, `${t} journée : seules les choses sans heure se glissent`, await nomsJ());
    await glisser('.journee li:nth-child(2) .poignee', '.journee li:nth-child(1)');
    verifier((await nomsJ())[0] === 'Une heure sur mon projet', `${t} journée : glisser change l'ordre`, await nomsJ());
    // Modifier depuis la journée, puis revenir à la journée
    await toucher(p, '.journee li:nth-child(2) .quoi');
    await capture('6c-modifier');
    await verifierEcran('modifier', '#feuille');
    await p.fill('#e-nom', 'Lire 30 minutes'); await p.fill('#e-heure', '21:00');
    await toucher(p, '#feuille button[type="submit"]');
    verifier((await nomsJ()).includes('Lire 30 minutes') && (await p.textContent('.journee')).includes('21 h'), `${t} journée : modifiée, de retour dans la journée`, await nomsJ());
    await toucher(p, '.toast-annuler');
    verifier((await nomsJ())[1] === 'Lire 20 minutes', `${t} journée : Annuler la remet`, await nomsJ());
    // Balayer à gauche : « Supprimer » apparaît, on supprime, puis Annuler
    await balayer('.journee li:nth-child(2)', 120);
    verifier(await p.locator('.journee li:nth-child(2).b-ouvert').count() === 1, `${t} petit balayage : Supprimer apparaît`);
    await capture('6b-journee-supprimer');
    { const sb = p.locator('.journee li:nth-child(2) .b-suppr'), bb = await sb.boundingBox(); await sb.tap({ position: { x: bb.width - 46, y: bb.height / 2 } }); await p.waitForTimeout(250); }
    verifier(!(await nomsJ()).includes('Lire 20 minutes') && (await nomsJ()).length === 3, `${t} Supprimer retire la chose`, await nomsJ());
    verifier(await p.locator('#toast:popover-open .toast-annuler').isVisible(), `${t} Annuler visible au-dessus de la feuille`);
    await toucher(p, '.toast-annuler');
    verifier((await nomsJ()).includes('Lire 20 minutes'), `${t} Annuler remet la chose`, await nomsJ());
    await balayer('.journee li:nth-child(2)', 330);
    verifier(!(await nomsJ()).includes('Lire 20 minutes'), `${t} grand balayage : supprimée tout de suite`, await nomsJ());
    await toucher(p, '.toast-annuler');
    verifier((await nomsJ()).length === 4, `${t} et Annuler la remet encore`, await nomsJ());
    await toucher(p, '[data-f="fermer"]');
    verifier((await p.textContent('#m-titre')) === 'Une heure sur mon projet', `${t} la carte suit l'ordre glissé`, await p.textContent('#m-titre'));

    // SOS : une envie, la vague, j'ai tenu
    await toucher(p, '.o-sos');
    verifier(await p.locator('#sos[open]').count() === 1, `${t} SOS s'ouvre`);
    await capture('7-sos-quoi');
    await toucher(p, '[data-s="quoi"][data-v="pmo"]');
    verifier(await p.locator('#sos.vague').count() === 1, `${t} la vague démarre dès le choix`);
    verifier((await p.textContent('.plan')).includes('marcher'), `${t} le plan est visible pendant la vague`);
    verifier(await p.locator('[data-s="tenu"]').count() === 0, `${t} pas de bouton J'ai tenu pendant la vague`);
    await p.clock.runFor(30000);
    verifier((await p.textContent('#s-reste')) === '1:00', `${t} la vague compte à rebours`, await p.textContent('#s-reste'));
    await capture('8-sos-vague');
    await verifierEcran('SOS vague', '#sos');
    await p.clock.runFor(61000);
    verifier((await p.textContent('#s-reste')).includes('Passée'), `${t} la vague passe`);
    await capture('9-sos-apres');
    await toucher(p, '[data-s="tenu"]');
    e = await etatApp(p);
    verifier(e.pmo.victoires === 1 && e.sos.length === 1 && e.sos[0].issue === 'tenu', `${t} une victoire notée`, e.pmo);

    // SOS : j'ai craqué, puis repartir
    await toucher(p, '.o-sos');
    await toucher(p, '[data-s="quoi"][data-v="pmo"]');
    await toucher(p, '[data-s="fin"]');
    await toucher(p, '[data-s="craque"]');
    verifier(await p.locator('#ecran[data-ecran="ecart"]').count() === 1, `${t} après J'ai craqué, l'écart`);
    await capture('10-ecart');
    await verifierEcran('écart');
    await toucher(p, '.puces label:has(input[value="ennui"])');
    await toucher(p, '#ecart button[type="submit"]');
    e = await etatApp(p);
    verifier(e.pmo.ecarts.length === 1 && e.pmo.ecarts[0].avant === 'ennui' && e.pmo.victoires === 1, `${t} l'écart noté, les victoires restent`, e.pmo);
    // Annuler l'écart, puis le refaire
    verifier(await p.locator('.toast-annuler').count() === 1, `${t} l'écart s'annule`);
    await toucher(p, '.toast-annuler');
    e = await etatApp(p);
    verifier(e.pmo.ecarts.length === 0, `${t} écart annulé`, e.pmo.ecarts.length);
    await toucher(p, '.o-sos'); await toucher(p, '[data-s="quoi"][data-v="pmo"]'); await toucher(p, '[data-s="fin"]'); await toucher(p, '[data-s="craque"]');
    await toucher(p, '.puces label:has(input[value="ennui"])');
    await toucher(p, '#ecart button[type="submit"]');
    // Je gère, merci : une victoire sans la vague
    await toucher(p, '.o-sos'); await toucher(p, '[data-s="gere"]');
    e = await etatApp(p);
    verifier(e.pmo.victoires === 2, `${t} « Je gère » note une victoire`, e.pmo.victoires);

    // Le suivi
    await toucher(p, '[data-a="onglet"][data-v="suivi"]');
    await capture('11-suivi');
    await verifierEcran('suivi');
    verifier((await p.textContent('.lignes')).includes('1'), `${t} une victoire au suivi`);
    await toucher(p, '[data-a="r-prenom"]');
    await p.fill('#r-v', 'Mehdi');
    await toucher(p, '#f-cadre button[type="submit"]');
    await toucher(p, '[data-a="onglet"][data-v="maintenant"]');

    // Le soir
    await p.clock.setSystemTime(new Date('2026-12-09T21:30:00'));
    await p.clock.runFor(61000);
    verifier(await p.locator('[data-a="soir"]').count() >= 1, `${t} le soir se propose à son heure`);
    await toucher(p, '.m-soir');
    verifier(await p.locator('#ecran[data-ecran="soir"]').count() === 1, `${t} l'écran du soir`);
    await toucher(p, '[data-a="garder"]');
    await toucher(p, '[data-a="demain"]');
    await p.fill('#c-nom', 'Sport'); await p.fill('#c-pas', 'Poser mes baskets devant la porte'); await p.fill('#c-heure', '07:30');
    await toucher(p, '#f-cadre button[type="submit"]');
    await p.check('[data-a="telephone"]');
    await capture('12-soir');
    await verifierEcran('soir');
    await toucher(p, '[data-a="bonne-nuit"]');
    verifier(await p.locator('#ecran[data-ecran="nuit"]').count() === 1, `${t} après Bonne nuit, la nuit`);
    verifier(await p.locator('#ecran .o-sos').count() === 1 && await p.locator('#onglets').isHidden(), `${t} la nuit : SOS et Bonne nuit seulement`);
    await capture('13-nuit');
    await verifierEcran('nuit');
    // « Pas encore couché » : retour à la journée, la nuit revient au prochain « Bonne nuit »
    await toucher(p, '[data-a="debout"]');
    verifier(await p.locator('#ecran[data-ecran="nuit"]').count() === 0, `${t} Pas encore : on quitte la nuit`);
    await p.reload(); await p.waitForTimeout(300);
    verifier(await p.locator('#ecran[data-ecran="nuit"]').count() === 0, `${t} Pas encore : tient après rechargement`);
    await toucher(p, '[data-a="soir"]');
    await toucher(p, '[data-a="bonne-nuit"]');
    verifier(await p.locator('#ecran[data-ecran="nuit"]').count() === 1, `${t} Bonne nuit, de nouveau la nuit`);

    // Le lendemain : la première chose de demain arrive en tête, avec ce qu'on a gardé
    await p.clock.setSystemTime(new Date('2026-12-10T07:10:00'));
    await p.reload(); await p.waitForTimeout(300);
    verifier(await p.locator('#ecran[data-ecran="matin"]').count() === 1, `${t} un nouveau matin`);
    const noms = await p.locator('.chose-quoi b').allTextContents();
    verifier(noms[0] === 'Sport' && noms.length >= 2, `${t} Sport en tête, et ce qu'on a gardé`, noms);
    verifier((await p.textContent('.e-titre')).includes('Mehdi'), `${t} bonjour Mehdi`);
    await capture('14-lendemain');

    // Réinitialiser, puis Annuler
    await toucher(p, '[data-a="onglet"][data-v="suivi"]');
    await toucher(p, '[data-a="r-reinit"]');
    await capture('15-reinitialiser');
    await toucher(p, '[data-q="0"]');
    let r = await etatApp(p);
    verifier(!r.prenom && Object.keys(r.jours).length <= 1 && r.sos.length === 0 && r.pmo.victoires === 0, `${t} réinitialiser efface tout`, { prenom: r.prenom, jours: Object.keys(r.jours), sos: r.sos.length });
    verifier(await p.locator('#ecran[data-ecran="matin"]').count() === 1, `${t} après réinitialiser, un matin tout neuf`);
    await toucher(p, '.toast-annuler');
    r = await etatApp(p);
    verifier(r.prenom === 'Mehdi' && r.sos.length > 0, `${t} Annuler remet tout`);

    verifier(p.errs.length === 0, `${t} aucune erreur`, p.errs);
    await p.context().close();
  }
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
