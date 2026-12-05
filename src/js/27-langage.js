  // ---------- Poser une étape en langage naturel (édition 40) ----------
  // « Muscu demain soir 1h15 » : ASCEND comprend la catégorie, le jour, le moment ou l'heure, la durée,
  // remplit la feuille au fil de la frappe, et garde « Muscu » pour nom. En haut, la crête du jour visé reçoit son drapeau.
  const NL_MOTS = {
    sport: "muscu|musculation|sport|salle|gym|footing|jogging|courir|course à pied|running|run|yoga|pilates|natation|nager|piscine|vélo|velo|foot|football|boxe|pompes|abdos|cardio|randonnée|rando|marche|padel|tennis|basket|crossfit|hiit|stretching|escalade|séance|seance|entraînement|entrainement",
    travail: "travail|taf|boulot|réunion|reunion|meeting|call|visio|client|projet|deep work|mails?|e-?mails?|dossier|rapport|présentation|presentation|pitch|code|coder|compta|factures?|devis|prospection|bureau",
    lecture: "lire|lecture|livre|roman|bouquin|chapitre",
    social: "dîner|diner|déjeuner|dejeuner|apéro|apero|amis?|famille|parents|maman|papa|soirée|soiree|anniv|anniversaire|café avec|cafe avec|copains?|copines?",
    sante: "médecin|medecin|docteur|dentiste|kiné|kine|méditer|mediter|méditation|meditation|respiration|sieste|sommeil|santé|sante|ostéo|osteo|psy|pharmacie|étirements|etirements"
  };
  const NL_SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const NL_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const NL_AV = "(?:^|[\\s,.;!?'’(])", NL_AP = "(?=$|[\\s,.;!?)])";      // bords de mot (les accents comptent comme des lettres)
  const nlRe = (motif, drap = 'giu') => new RegExp(NL_AV + '(?:' + motif + ')' + NL_AP, drap);
  const NL_HEURE_MOMENT = { matin: 9 * 60, aprem: 14 * 60, soir: 19 * 60 };

  function comprendre(brut, auj = aujourdhui()) {
    const t = brut.toLowerCase(), pris = [], r = { brut: brut.trim(), morceaux: [] };
    const libre = (a, b) => !pris.some(([x, y]) => a < y && b > x);
    const prendre = (re, f) => { re.lastIndex = 0; let m; while ((m = re.exec(t))) { if (libre(m.index, m.index + m[0].length) && f(m) !== false) pris.push([m.index, m.index + m[0].length]); if (!re.global) break; } };
    const jourDans = n => decaler(auj, n);
    // Le jour
    prendre(nlRe("(?:pour |le )?(?:après|apres)[- ]demain"), () => { if (r.date) return false; r.date = jourDans(2); });
    prendre(nlRe("(?:pour )?demain"), () => { if (r.date) return false; r.date = jourDans(1); });
    prendre(nlRe("(?:pour )?(?:aujourd'hui|aujourd’hui|auj)"), () => { if (r.date) return false; r.date = auj; });
    prendre(nlRe("ce (soir|matin)|cet (?:après-midi|apres-midi|aprem|aprèm)"), m => { if (r.date && r.date !== auj) return false; r.date = auj; r.moment = m[1] === 'soir' ? 'soir' : m[1] === 'matin' ? 'matin' : 'aprem'; });
    prendre(nlRe("(?:ce |le )?(" + NL_SEMAINE.join('|') + ")( prochain)?"), m => {
      if (r.date) return false;
      const cible = NL_SEMAINE.indexOf(m[1]), ici = parse(auj).getDay();
      let n = (cible - ici + 7) % 7; if (m[2] && n === 0) n = 7;
      r.date = jourDans(n);
    });
    prendre(nlRe("le (\\d{1,2})(?:er)?(?: (" + NL_MOIS.join('|') + "|fevrier|aout|decembre))?"), m => {
      const j = +m[1]; if (r.date || j < 1 || j > 31) return false;
      const d = parse(auj); let mois = m[2] ? NL_MOIS.indexOf(m[2].replace('fevrier', 'février').replace('aout', 'août').replace('decembre', 'décembre')) : d.getMonth(), an = d.getFullYear();
      let k = dk(new Date(an, mois, j));
      if (k < auj) k = m[2] ? dk(new Date(an + 1, mois, j)) : dk(new Date(an, mois + 1, j));
      r.date = k;
    });
    // Le moment
    prendre(nlRe("(?:le |en |dans la )?(matin|matinée|matinee)"), () => { if (r.moment) return false; r.moment = 'matin'; });
    prendre(nlRe("(?:l'|l’|en |dans l'|dans l’)?(?:après-midi|apres-midi|aprem|aprèm)"), () => { if (r.moment) return false; r.moment = 'aprem'; });
    prendre(nlRe("(?:le |en |dans la )?(soir|soirée|soiree)"), () => { if (r.moment) return false; r.moment = 'soir'; });
    // Les durées en mots, puis l'heure et la durée en chiffres
    prendre(nlRe("(?:pendant |durant |pour )?(?:une |1 )?demi-heure"), () => { r.duree = 30; });
    prendre(nlRe("(?:pendant |durant |pour )?un quart d'heure"), () => { r.duree = 15; });
    prendre(nlRe("(?:pendant |durant |pour )(une|deux|trois) heures?"), m => { r.duree = { une: 60, deux: 120, trois: 180 }[m[1]]; });
    prendre(nlRe("(?:(à|a|vers|dès|des|pendant|durant|pour) )?(\\d{1,2}) ?(h|:)(?: ?(\\d{2}))?(?:min)?"), m => {
      const h = +m[2], mn = m[4] ? +m[4] : 0, prep = m[1] || '';
      if (h > 23 || mn > 59) return false;
      const duree = /pendant|durant|pour/.test(prep) || (m[3] !== ':' && !/à|a|vers|dès|des/.test(prep) && (h <= 4 || r.debut != null));
      if (duree) { if (r.duree) return false; r.duree = h * 60 + mn; } else { if (r.debut != null) return false; r.debut = h * 60 + mn; }
    });
    prendre(nlRe("(?:pendant |durant |pour )?(\\d{1,3}) ?(?:min|mn|minutes?)"), m => { if (r.duree || +m[1] < 5 || +m[1] > 600) return false; r.duree = +m[1]; });
    prendre(nlRe("(?:à |a |vers )?midi"), () => { if (r.debut != null) return false; r.debut = 12 * 60; });
    // Le type
    if (nlRe("temps pour moi", 'iu').test(t)) r.type = 'libre';
    else if (nlRe("sans (?:écran|ecran)s?", 'iu').test(t)) r.type = 'sansecran';
    else if (nlRe("rdv|rendez-vous|rendez vous", 'iu').test(t)) r.type = 'evenement';
    // Le nom : ce qui reste, sans les mots de liaison laissés seuls aux bords
    let reste = '';
    for (let i = 0; i < brut.length; i++) reste += pris.some(([a, b]) => i >= a && i < b) ? ' ' : brut[i];
    reste = reste.replace(/\s+/g, ' ').trim().replace(/^(?:(?:à|a|le|la|de|pour|pendant|et|,|-)\s+)+/i, '').replace(/(?:\s+(?:à|a|le|la|de|du|pour|pendant|et|,|-))+$/i, '').replace(/\s+([,.])/g, '$1').replace(/[,\-–\s]+$/, '').trim();
    r.titre = reste ? reste.charAt(0).toUpperCase() + reste.slice(1) : '';
    // La catégorie, d'après les mots du nom (les catégories de l'utilisateur d'abord, par leur nom)
    const mots = r.titre.toLowerCase();
    const parNom = catsActives().find(c => c.nom && nlRe(c.nom.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu').test(mots));
    const parMot = Object.keys(NL_MOTS).find(id => catsActives().some(c => c.id === id) && nlRe(NL_MOTS[id], 'iu').test(mots));
    r.cat = (parNom || {}).id || parMot || null;
    if (r.debut != null) r.moment = null;
    // Ce qui a été compris, pour l'afficher en puces
    if (r.cat) { const c = cat(r.cat); r.morceaux.push({ q: 'cat', texte: c.nom, ic: c.icone, c: c.couleur }); }
    if (r.date) r.morceaux.push({ q: 'jour', texte: r.date === auj ? "Aujourd'hui" : r.date === decaler(auj, 1) ? 'Demain' : cap(fmt(r.date, { weekday: 'short', day: 'numeric' })).replace('.', '') });
    if (r.debut != null) r.morceaux.push({ q: 'heure', texte: hhmm(r.debut) });
    else if (r.moment) r.morceaux.push({ q: 'moment', texte: CONFIG.moments[r.moment].nom });
    if (r.duree) r.morceaux.push({ q: 'duree', texte: duree(r.duree) });
    if (r.type) r.morceaux.push({ q: 'type', texte: { libre: 'Temps pour moi', sansecran: 'Sans écran', evenement: 'Événement' }[r.type] });
    return r;
  }

  // Au fil de la frappe : on remplit ce qui vient d'être compris (une puce touchée ensuite garde la main)
  function saisieNaturelle() {
    if (!U.edition || U.edition.o) return;
    const r = comprendre(champT('titre').value), prec = U.edition.nl || {};
    const change = f => JSON.stringify(r[f] == null ? null : r[f]) !== JSON.stringify(prec[f] == null ? null : prec[f]);
    if (r.type && change('type')) { const b = TF.querySelector(`input[name="type"][value="${r.type}"]`); if (b) b.checked = true; }
    const type = (TF.querySelector('input[name="type"]:checked') || {}).value || 'tache';
    if (r.cat && change('cat')) U.edition.cat = r.cat;
    if (r.date && change('date')) champT('date').value = r.date;
    if (r.duree && change('duree')) U.edition.duree = r.duree;
    const heure = r.debut != null ? r.debut : r.moment && type !== 'tache' ? NL_HEURE_MOMENT[r.moment] : null;
    if (heure != null && (change('debut') || change('moment') || change('duree'))) {
      U.edition.flou = false; U.edition.moment = null;
      champT('debut').value = hhmm(heure); champT('fin').value = hhmm(Math.min(heure + (U.edition.duree > 0 ? U.edition.duree : 60), 1440) % 1440);
    } else if (r.moment && change('moment')) { U.edition.flou = true; U.edition.moment = r.moment; }
    else if (r.duree && change('duree') && !U.edition.flou) { const d = versMin(champT('debut').value); if (d != null) champT('fin').value = hhmm(Math.min(d + r.duree, 1440) % 1440); }
    U.edition.nl = r;
    const z = $('#t-compris');
    if (z) {
      const vu = r.morceaux.length && r.titre !== r.brut;
      z.hidden = !vu;
      const html = vu ? r.morceaux.map((m, i) => `<span class="nl-puce${m.q === 'cat' ? ' cat' : ''}" style="${m.c ? `--c:${m.c};` : ''}animation-delay:${(i * .06).toFixed(2)}s">${m.ic ? `<i aria-hidden="true">${m.ic}</i>` : ''}${esc(m.texte)}</span>`).join('')
        + (r.titre ? `<span class="nl-nom">Nom : <b>${esc(r.titre)}</b></span>` : '') : '';
      if (z.dataset.h !== html) { z.dataset.h = html; z.innerHTML = html; z.setAttribute('aria-label', vu ? 'Compris : ' + r.morceaux.map(m => m.texte).join(', ') + (r.titre ? `. Nom : ${r.titre}` : '') : ''); }
    }
    majTache();
  }
  TF.addEventListener('input', e => { if (e.target.name === 'titre') saisieNaturelle(); });

  // L'aperçu : la crête du jour visé, avec ses étapes, et le drapeau de la nouvelle qui tombe à sa place
  function apercuEtape() {
    const z = $('#t-apercu');
    if (!z || !U.edition || U.edition.o) return;
    const type = (TF.querySelector('input[name="type"]:checked') || {}).value || 'tache', date = champT('date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { z.hidden = true; return; }
    z.hidden = false;
    const flou = U.edition.flou && (type === 'tache' || type === 'evenement'), mom = type === 'tache' && flou ? U.edition.moment : null;
    const m = mom ? CONFIG.moments[mom].a + 90 : flou ? null : versMin(champT('debut').value);
    const L = LUMIERES[lumiereDe(m == null ? 12 * 60 : m)];
    const c = type === 'tache' ? cat(U.edition.cat).couleur : JOMO[type].couleur;
    const p = type === 'tache' ? cat(U.edition.cat).points : type === 'evenement' ? 0 : CONFIG.points[type];
    const autres = duJour(date).filter(o => !o.el.flou && o.el.type !== 'evenement');
    const valeurDe = o => o.el.type === 'tache' ? valeur(o.el) : CONFIG.points[o.el.type];
    const etapes = autres.map(o => ({ m: o.el.debut, p: valeurDe(o) })).concat(m != null && p ? [{ m, p }] : []);
    const K = Math.min(.16, 34 / Math.max(1, etapes.reduce((a, e) => a + e.p, 0)));
    const y = x => 76 + 3 * Math.sin(x / 23) + 2 * Math.sin(x / 9 + 1.3) - etapes.reduce((a, e) => a + e.p * K * sigmo((x - PX(e.m / 60)) / 5), 0);
    const ligne = relief(y, 0, 392, 3);
    const loin = relief(x => 44 + 8 * Math.sin(x / 37 + .5) + 5 * Math.sin(x / 13 + 2) + 3 * Math.abs(Math.sin(x / 6.5)), 0, 392);
    const reperes = autres.filter(o => o.el.debut >= 6 * 60).map(o => { const x = PX(o.el.debut / 60), yy = y(x); return `<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="2.6" fill="${look(o.el).couleur}" stroke="#fff" stroke-width="1.5"/>`; }).join('');
    const cle = `${date}|${m}|${c}`, tombe = z.dataset.cle !== cle;
    z.dataset.cle = cle;
    const x = m != null ? Math.max(14, Math.min(376, PX(Math.max(6, m / 60)))) : null, yy = x != null ? y(x) : 0;
    const titre = (U.edition.nl && U.edition.nl.titre) || champT('titre').value.trim() || (type === 'tache' ? 'Nouvelle étape' : JOMO[type].nom);
    const etiquette = x != null ? `<span class="ap-etiquette${x > 200 ? ' gauche' : ''}" style="left:${(x / 3.9).toFixed(2)}%;top:${(yy / 96 * 100 - 34).toFixed(1)}%">${p ? `<b><i style="background:${c}"></i>+${p}</b>` : ''}${mom ? CONFIG.moments[mom].nom.toUpperCase() : hhmm(m)} · ${esc(titre.length > 18 ? titre.slice(0, 17) + '…' : titre)}</span>`
      : `<span class="ap-etiquette milieu">${p ? `<b><i style="background:${c}"></i>+${p}</b>` : ''}Dans la journée · ${esc(titre.length > 18 ? titre.slice(0, 17) + '…' : titre)}</span>`;
    z.innerHTML = `<svg viewBox="0 0 390 96" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="ap-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.ciel[0]}"/><stop offset="1" stop-color="${L.ciel[2]}"/></linearGradient>
        <linearGradient id="ap-terre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.pres[0]}"/><stop offset="1" stop-color="${L.pres[1]}"/></linearGradient></defs>
      <rect width="390" height="96" fill="url(#ap-ciel)"/><path d="${chemin(loin)}L392 96L0 96Z" fill="${L.loin}"/>
      <path d="${chemin(ligne)}L392 96L0 96Z" fill="url(#ap-terre)"/><path d="${chemin(ligne)}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.6" stroke-dasharray=".5 5" stroke-linecap="round"/>
      ${reperes}
      ${x != null ? `<circle class="ap-onde${tombe ? ' joue' : ''}" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="7" fill="none" stroke="#fff" stroke-width="1.6"/>
      <g class="ap-drapeau${tombe ? ' tombe' : ''}"><path d="M${x.toFixed(1)} ${yy.toFixed(1)}V${(yy - 18).toFixed(1)}" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M${x.toFixed(1)} ${(yy - 18).toFixed(1)}l10 3.2l-10 3.2Z" fill="${c}"/><circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="3.6" fill="${c}" stroke="#fff" stroke-width="1.8"/></g>` : ''}
    </svg>${etiquette}`;
  }
  window.__comprendre = comprendre;          // pour les tests automatiques
