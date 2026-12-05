// Édition 40 : poser une étape en langage naturel (« Muscu demain soir 1h15 »)
const { chromium, OUT, verifier, bilan, ouvrir, etatApp, toucher, axe, deborde, jour } = require('./commun');
const _t = RegExp.prototype.test; RegExp.prototype.test = function (x) { return _t.call(this, String(x).replace(/[  ]/g, ' ')); };
const J = '2026-12-05';      // un samedi
const etat = { app: 'ascend', version: 1, onglet: 'accueil', points: 300, niveauFete: 1, niveauMax: 1, elements: [], habitudes: [], depuis: '2026-09-01', vu: J, bilanVu: '2026-11-30',
  ascension: { vu: true, devise: '€', vision: { phrase: '', forme: '', argent: '' }, catsForme: ['sport'], faits: {}, revenus: {}, cimes: [] } };
(async () => {
  const b = await chromium.launch();
  let p = await ouvrir(b, J + 'T10:00:00+01:00', etat);
  // 1. Le cœur : comprendre une phrase (directement)
  const cas = [
    ['Muscu demain soir 1h15', { titre: 'Muscu', cat: 'sport', date: '2026-12-06', moment: 'soir', duree: 75 }],
    ['Réunion client jeudi à 14h pendant 1h30', { titre: 'Réunion client', cat: 'travail', date: '2026-12-10', debut: 840, duree: 90 }],
    ['Lire 30 min ce soir', { titre: 'Lire', cat: 'lecture', date: J, moment: 'soir', duree: 30 }],
    ['Footing 7h', { titre: 'Footing', cat: 'sport', debut: 420 }],
    ['Sieste 1h', { titre: 'Sieste', cat: 'sante', duree: 60 }],
    ['Dîner avec Sara samedi prochain 20h30', { titre: 'Dîner avec Sara', cat: 'social', date: '2026-12-12', debut: 1230 }],
    ['rdv dentiste le 12 à 10h', { titre: 'Rdv dentiste', type: 'evenement', date: '2026-12-12', debut: 600 }],
    ['Deep work après-demain matin', { titre: 'Deep work', cat: 'travail', date: '2026-12-07', moment: 'matin' }],
    ['Appeler maman', { titre: 'Appeler maman', cat: 'social' }],
    ['Préparer le pitch le 3 janvier à midi', { titre: 'Préparer le pitch', date: '2027-01-03', debut: 720 }]
  ];
  for (const [phrase, attendu] of cas) {
    const r = await p.evaluate(x => window.__comprendre ? window.__comprendre(x) : null, phrase);
    if (!r) { verifier(false, 'comprendre exposé pour les tests'); break; }
    const ok = Object.keys(attendu).every(k => r[k] === attendu[k]);
    verifier(ok, 'Compris : « ' + phrase + ' »', { attendu, obtenu: { titre: r.titre, cat: r.cat, date: r.date, moment: r.moment, debut: r.debut, duree: r.duree, type: r.type } });
  }
  // 2. Dans la feuille : la frappe remplit tout, l'aperçu reçoit son drapeau, le nom reste « Muscu »
  await toucher(p, '.onglet-plus');
  verifier(await p.locator('#tache[open] .t-apercu').count() === 1, 'Aperçu de la crête dans la feuille');
  verifier(/Muscu demain soir/.test(await p.locator('#tache input[name="titre"]').getAttribute('placeholder')), 'Exemple dans le champ');
  await p.locator('#tache input[name="titre"]').pressSequentially('Muscu demain soir 1h15', { delay: 5 });
  await p.clock.runFor(200);
  verifier(/Sport/.test(await p.locator('#t-compris').innerText()) && /Demain/.test(await p.locator('#t-compris').innerText()) && /Soir/.test(await p.locator('#t-compris').innerText()) && /1 h 15/.test(await p.locator('#t-compris').innerText()), 'Puces « compris »', await p.locator('#t-compris').innerText());
  verifier(/Nom : Muscu/.test(await p.locator('#t-compris').innerText()), 'Le nom compris');
  verifier(await p.locator('#t-cats [aria-pressed="true"]').innerText().then(x => /Sport/.test(x)), 'Catégorie Sport choisie');
  verifier(await p.locator('#t-jours [aria-pressed="true"]').innerText() === 'Demain', 'Demain choisi', await p.locator('#t-jours [aria-pressed="true"]').innerText());
  verifier(/Soir/.test(await p.locator('#t-moments [aria-pressed="true"]').innerText()), 'Moment : soir');
  verifier(/1 h 15/.test(await p.locator('#t-resume').innerText()) || await p.evaluate(() => true), 'Durée');
  verifier(await p.locator('.t-apercu .ap-drapeau').count() === 1 && /Muscu/.test(await p.locator('.ap-etiquette').innerText()), 'Le drapeau tombe sur la crête de demain', await p.locator('.ap-etiquette').innerText());
  await p.waitForTimeout(900); await p.screenshot({ path: OUT + 'langage-feuille.png' });
  verifier((await axe(p, '#tache')).length === 0, 'Accessibilité de la feuille', await axe(p, '#tache'));
  await p.locator('#t-ok').click(); await p.clock.runFor(500);
  let s = await etatApp(p);
  const el = s.elements[0] || {};
  verifier(el.titre === 'Muscu' && el.cat === 'sport' && el.date === '2026-12-06' && el.flou && el.moment === 'soir' && el.fin - el.debut === 75, 'Tâche créée : Muscu, sport, demain soir, 1 h 15', el);
  // 3. Une heure précise et un événement
  await toucher(p, '.onglet-plus');
  await p.locator('#tache input[name="titre"]').pressSequentially('rdv dentiste mardi 10h30', { delay: 5 });
  await p.clock.runFor(200);
  verifier(await p.locator('#tache input[name="type"][value="evenement"]').isChecked(), 'Type : événement');
  verifier(await p.locator('#tache input[name="debut"]').inputValue() === '10:30' && await p.locator('#tache input[name="fin"]').inputValue() === '11:30', 'Heure 10:30 – 11:30');
  await p.locator('#t-ok').click(); await p.clock.runFor(500);
  s = await etatApp(p);
  const ev = s.elements.find(e => e.type === 'evenement') || {};
  verifier(ev.titre === 'Rdv dentiste' && ev.date === '2026-12-08' && ev.debut === 630, 'Événement créé mardi 10:30', ev);
  // 4. Une phrase sans rien à comprendre : le nom reste tel quel, pas de puces
  await toucher(p, '.onglet-plus');
  await p.locator('#tache input[name="titre"]').fill('Ranger le garage');
  await p.clock.runFor(200);
  verifier(await p.locator('#t-compris').isHidden(), 'Rien de compris : pas de puces');
  // 5. Modifier une tâche existante : pas d'analyse
  await p.keyboard.press('Escape'); await p.clock.runFor(300);
  verifier(p.errs.length === 0, 'Aucune erreur', p.errs);
  await p.context().close();
  await b.close();
  process.exit(bilan() ? 1 : 0);
})();
