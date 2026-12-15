  // ---------- Maintenant : une seule carte, posée sur la pile de la journée ----------
  function htmlMaintenant() {
    const j = jour(), liste = ordre(j), a = avancement(j), n = joursSansPMO();
    const haut = `<header class="m-haut">
      <span>${a.total ? `<b class="chiffres">${a.faites} sur ${a.total}</b> aujourd'hui` : ''}</span>
      <button type="button" class="m-compteur" data-a="suivi"><span>${texteCompteur(n)}</span>${ICONE.chevron}</button>
    </header>`;
    if (!liste.length) {
      const f = j.choses.filter(faite), minis = f.filter(c => c.etat === 'mini').length;
      return haut + `<div class="pile"><section class="carte-une" aria-labelledby="m-titre">
        <h1 id="m-titre">Tout est fait.</h1>
        <p class="raison">${f.length ? `${cap(pluriel(f.length, 'chose'))} aujourd'hui${minis ? `, dont ${enLettres(minis)} en version mini` : ''}. Ça compte.` : 'Rien d\'autre aujourd\'hui. Repose-toi.'}</p>
        <button type="button" class="bouton encre" data-a="soir">Le soir, 2 minutes ${ICONE.fleche}</button>
        <div class="sorties"><button type="button" data-a="ajouter">Ajouter une chose</button></div>
      </section></div>`;
    }
    const c = liste[0], mini = enMini(j, c), long = c.nom.length > 34;
    const suivantes = j.reduite ? [] : liste.slice(1, 3);
    const pile = suivantes.map((s, i) => `<div class="pile-${i + 1}"><span class="quoi">${esc(s.nom)}</span>${s.heure != null ? `<small>${hhmm(s.heure)}</small>` : enMini(j, s) ? '<small>mini</small>' : s.duree ? `<small>${dureeTexte(s.duree)}</small>` : ''}</div>`).join('');
    const reste = liste.length - 1 - suivantes.length;
    return haut + `<div class="pile">
      <section class="carte-une" aria-labelledby="m-titre">
        <h1 id="m-titre"${long ? ' class="long"' : ''}>${esc(c.nom)}</h1>
        <p class="raison">${esc(raison(j, c))}</p>
        ${mini || c.pas ? `<div class="pas"><span class="pas-tag">${mini ? 'Version mini' : 'Premier pas · 2 min'}</span><span class="pas-texte">${esc(mini ? c.mini : c.pas)}</span></div>` : ''}
        <button type="button" class="bouton encre" data-a="commencer" data-id="${c.id}">Je m'y mets${c.duree && !mini ? `<span class="b-duree">${dureeTexte(c.duree)}</span>` : ''} ${ICONE.fleche}</button>
        <div class="sorties">
          <button type="button" data-a="trop-dur" data-id="${c.id}">Trop dur<small>plus petit</small></button>
          <button type="button" data-a="energie" data-id="${c.id}">${mini ? 'Version entière<small>tu peux</small>' : 'Pas d\'énergie<small>version mini</small>'}</button>
          <button type="button" data-a="plus-tard" data-id="${c.id}"${liste.length < 2 ? ' disabled' : ''}>Plus tard<small>la suite</small></button>
        </div>
      </section>
      ${pile}
      <div class="m-liens">${j.reduite ? '<button type="button" class="lien" data-a="toute-journee">Revoir toute la journée</button>' : `<button type="button" class="lien" data-a="journee">Voir la journée${reste > 0 ? ` (${liste.length})` : ''}</button>`}</div>
      ${estSoir() ? `<button type="button" class="m-soir" data-a="soir"><span>Le soir, 2 minutes</span>${ICONE.lune}</button>` : ''}
    </div>`;
  }
  // En haut de Maintenant : les jours sans PMO ; à zéro, après un écart, ce qui reste (les victoires), jamais un zéro qui fait mal
  function texteCompteur(n) {
    if (n > 0) return `<span class="chiffres">${n}</span> ${n > 1 ? 'jours' : 'jour'} sans PMO`;
    const v = S.pmo.victoires;
    return v ? `<span class="chiffres">${v}</span> ${v > 1 ? 'victoires' : 'victoire'}` : 'Premier jour';
  }
  const trouverChose = idc => { const j = jour(); return j && j.choses.find(c => c.id === idc); };

  // « Trop dur » : rendre le premier pas plus petit (l'app propose, ou tu l'écris)
  const PETITS_PAS = ['Prépare seulement ce qu\'il faut.', 'Fais-le 2 minutes, puis arrête-toi si tu veux.', 'Écris la toute première action.', 'Ouvre-le, c\'est tout.'];
  function tropDur(c) {
    feuille(`${enTeteFeuille('Plus petit, alors.')}
      <p class="f-note">Le premier pas doit tenir en 2 minutes. Choisis-en un plus petit, ou écris le tien.</p>
      <div class="idees">${PETITS_PAS.map((p, i) => `<button type="button" data-f="idee" data-i="${i}">${esc(p)}</button>`).join('')}</div>
      <label class="champ">Ton premier pas<textarea id="f-pas" maxlength="140" autofocus>${esc(c.pas)}</textarea></label>
      <p class="f-erreur" id="f-erreur" role="alert"></p>
      <div class="f-actions"><button type="submit" class="bouton majorelle">C'est ce pas-là</button></div>`, {
      idee: b => { $('#f-pas').value = PETITS_PAS[Number(b.dataset.i)]; $('#f-pas').focus(); },
      valider: () => {
        const t = $('#f-pas').value.trim();
        if (!t) { $('#f-erreur').textContent = 'Écris un premier pas, même minuscule.'; $('#f-pas').focus(); return; }
        c.pas = t; c.enMini = false; sauver(); FE.close(); render(); dire('Premier pas changé. Juste celui-là.');
      }
    }, '#f-pas');
  }
  // « Pas d'énergie » : la version mini (écrite sur place s'il n'y en a pas)
  function pasDEnergie(c) {
    const j = jour();
    if (enMini(j, c)) { c.enMini = false; c.versionEntiere = true; sauver(); render(); dire('Version entière. Tu peux.'); return; }
    if (c.mini) { c.enMini = true; c.versionEntiere = false; sauver(); render(); dire('Version mini. Ça compte pareil.'); return; }
    feuille(`${enTeteFeuille('La version mini')}
      <p class="f-note">Quand l'énergie manque, une version plus petite compte pareil. Laquelle pour « ${esc(c.nom)} » ?</p>
      <label class="champ">Version mini<input id="f-mini" maxlength="80" placeholder="Ex. : 15 min de marche" autofocus></label>
      <p class="f-erreur" id="f-erreur" role="alert"></p>
      <div class="f-actions"><button type="submit" class="bouton majorelle">Passer en mini</button>
        <button type="button" class="bouton clair" data-f="plus-tard">Plutôt plus tard</button></div>`, {
      valider: () => {
        const t = $('#f-mini').value.trim();
        if (!t) { $('#f-erreur').textContent = 'Écris une version mini, ou choisis « Plutôt plus tard ».'; $('#f-mini').focus(); return; }
        c.mini = t; c.enMini = true; sauver(); FE.close(); render(); dire('Version mini. Ça compte pareil.');
      },
      'plus-tard': () => { FE.close(); plusTard(c); }
    }, '#f-mini');
  }
  function plusTard(c) {
    const j = jour();
    if (ordre(j).length < 2) return;
    c.reports = (c.reports || 0) + 1;
    // Avec un ordre glissé à la main, « Plus tard » la range après les autres choses sans heure
    if (j.ordreMain && c.heure == null) { j.choses = j.choses.filter(x => x !== c); j.choses.push(c); }
    sauver(); render(); dire('Ce sera pour après. Voici la suite.');
  }
  function marquer(c, etat) {
    c.etat = etat;
    if (S.enCours && S.enCours.id === c.id) S.enCours = null;
    sauver();
  }
  // Toute la journée, dans une feuille : cocher, remettre, ajouter
  function feuilleJournee() {
    const j = jour(), liste = [...ordre(j), ...j.choses.filter(c => !aFaire(c))];
    const mobiles = liste.filter(c => aFaire(c) && c.heure == null), glisse = mobiles.length > 1;
    const ligne = c => `<li class="${faite(c) ? 'fait' : ''}" data-id="${c.id}"><div class="b-contenu">
      <button type="button" class="coche${faite(c) ? ' ok' : ''}" data-f="cocher" data-id="${c.id}" aria-label="${esc(c.nom)} : ${faite(c) ? 'faite, décocher' : 'cocher comme faite'}" aria-pressed="${faite(c)}">${faite(c) ? ICONE.coche : ''}</button>
      <button type="button" class="quoi" data-f="modifier" data-id="${c.id}" aria-label="Modifier ${esc(c.nom)}"><b>${esc(c.nom)}</b><small>${[c.heure != null ? hhmm(c.heure) : '', c.duree && aFaire(c) ? dureeTexte(c.duree) : '', c.etat === 'mini' ? 'faite en mini' : c.etat === 'demain' ? 'pour demain' : c.etat === 'parti' ? 'laissée partir' : esc(c.pas)].filter(Boolean).join(' · ')}</small></button>${glisse && mobiles.includes(c) ? poignee(c) : ''}</div>${boutonSuppr(c)}</li>`;
    feuille(`${enTeteFeuille('Ta journée')}
      <p class="f-note">${glisse ? 'Touche une chose pour la modifier. Tiens les points pour changer l\'ordre, balaie vers la gauche pour supprimer.' : 'Touche une chose pour la modifier. Balaie-la vers la gauche pour la supprimer.'}</p>
      <ul class="journee" data-glisser="journee" data-balayer="journee">${liste.map(ligne).join('')}</ul>
      <div class="f-actions"><button type="button" class="bouton clair" data-f="ajouter"${j.choses.filter(c => c.etat !== 'parti').length >= MAX_CHOSES ? ' disabled' : ''}>Ajouter une chose</button></div>`, {
      cocher: b => { const c = trouverChose(b.dataset.id); if (!c) return; c.etat = faite(c) ? null : 'fait'; sauver(); render(); feuilleJournee(); },
      ajouter: () => feuilleAjout(),
      modifier: b => { const c = trouverChose(b.dataset.id); if (c) feuilleModifier(c, true); }
    });
  }
  function feuilleAjout() {
    const j = jour();
    if (j.choses.filter(c => c.etat !== 'parti').length >= MAX_CHOSES) { dire('Cinq choses au plus. Le reste attendra demain.'); return; }
    feuille(`${enTeteFeuille('Une chose de plus')}
      ${champsChose()}
      <p class="f-erreur" id="f-erreur" role="alert"></p>
      <div class="f-actions"><button type="submit" class="bouton majorelle">Ajouter</button></div>`, {
      valider: () => {
        const c = lireChose(FC);
        if (!c) return;
        j.choses.push(c); sauver(); FE.close(); render(); dire('Ajoutée. ARISE la place dans ta journée.');
      }
    }, '#c-nom');
  }
  // Les champs d'une chose (le matin, ou en cours de journée)
  // Les champs d'une chose. c : la chose à modifier (sinon vides) ; p : le préfixe des id (c au matin et pour ajouter, e pour modifier)
  function champsChose(c = {}, p = 'c') {
    const v = x => x ? ` value="${esc(x)}"` : '';
    const duree = c.duree && !DUREES.includes(c.duree) ? [...DUREES, c.duree].sort((x, y) => x - y) : DUREES;
    return `<label class="champ">Une chose<input id="${p}-nom" maxlength="60" placeholder="Ex. : 1 h sur mon projet" autocomplete="off"${v(c.nom)}></label>
      <label class="champ">Son premier pas, si tu veux<input id="${p}-pas" maxlength="140" placeholder="Ex. : ouvrir le document (2 minutes)" autocomplete="off"${v(c.pas)}></label>
      <div class="deux-champs"><label class="champ">Heure<input id="${p}-heure" type="time"${c.heure != null ? ` value="${deux(Math.floor(c.heure / 60) % 24)}:${deux(c.heure % 60)}"` : ''}></label>
        <label class="champ">Durée<select id="${p}-duree"><option value="">Aucune</option>${duree.map(m => `<option value="${m}"${c.duree === m ? ' selected' : ''}>${dureeTexte(m)}</option>`).join('')}</select></label></div>
      <label class="champ">Version mini<input id="${p}-mini" maxlength="80" placeholder="Si pas d'énergie" autocomplete="off"${v(c.mini)}></label>`;
  }
  function lireChose(r, p = 'c') {
    const nom = $(`#${p}-nom`, r).value.trim(), pas = $(`#${p}-pas`, r).value.trim();
    const err = $('#f-erreur', r) || $('#m-erreur', r);
    if (!nom) { err.textContent = 'Donne un nom à cette chose.'; $(`#${p}-nom`, r).focus(); return null; }
    err.textContent = '';
    return { id: id(), nom, pas, heure: versMin($(`#${p}-heure`, r).value), duree: Number($(`#${p}-duree`, r).value) || null, mini: $(`#${p}-mini`, r).value.trim(), etat: null, reports: 0 };
  }
  // Modifier une chose : son nom, son premier pas, son heure, sa durée, sa version mini. retour : rouvrir « Ta journée » après
  function feuilleModifier(c, retour) {
    const revenir = () => { if (retour) feuilleJournee(); else FE.close(); };
    feuille(`${enTeteFeuille('Modifier')}
      ${champsChose(c, 'e')}
      <p class="f-erreur" id="f-erreur" role="alert"></p>
      <div class="f-actions"><button type="submit" class="bouton majorelle">Enregistrer</button>
        ${retour ? '<button type="button" class="lien" data-f="retour">Revenir à la journée</button>' : ''}</div>`, {
      valider: () => {
        const n = lireChose(FC, 'e');
        if (!n) return;
        const avant = photo();
        // Sans version mini, plus de mode mini pour cette chose
        Object.assign(c, { nom: n.nom, pas: n.pas, heure: n.heure, duree: n.duree, mini: n.mini });
        if (!c.mini) c.enMini = false;
        sauver(); render(); revenir();
        dire('Modifiée.', () => { retablir(avant, 'Comme avant.'); if (FE.open && retour) feuilleJournee(); });
      },
      retour: () => feuilleJournee()
    }, '#e-nom');
  }

  // ---------- Je m'y mets : le minuteur plein écran ----------
  const MN = $('#minuteur');
  function commencer(c) {
    // Le toucher « Je m'y mets » autorise le son de fin (iOS ne joue de son qu'après un geste)
    if (c.duree) { try { U.audio = U.audio || new (window.AudioContext || window.webkitAudioContext)(); U.audio.resume(); } catch (e) { /* pas de son */ } }
    if (!S.enCours || S.enCours.id !== c.id) S.enCours = { id: c.id, k: aujourdhui(), debut: Date.now() };
    sauver();
    ouvrirMinuteur();
  }
  function ouvrirMinuteur() {
    const c = S.enCours && (S.jours[S.enCours.k] || { choses: [] }).choses.find(x => x.id === S.enCours.id);
    if (!c) { S.enCours = null; ecrire(); return; }
    const j = S.jours[S.enCours.k], mini = enMini(j, c);
    // Avec une durée (et pas en version mini), le minuteur compte à rebours ; sans, il compte le temps passé
    U.mnDuree = c.duree && !mini ? c.duree * 60 : 0;
    MN.innerHTML = `<div class="p-cadre">
      <div class="p-haut"><button type="button" class="rond" data-m="arreter" aria-label="Arrêter et revenir">${ICONE.croix}</button><span>Concentration</span></div>
      <h2 class="p-titre" id="mn-titre">${esc(c.nom)}</h2>
      ${mini || c.pas ? `<p class="mn-pas"><b>${mini ? 'Version mini' : 'Premier pas'}</b> · ${esc(mini ? c.mini : c.pas)}</p>` : ''}
      <p class="mn-temps" id="mn-temps" role="timer" aria-label="${U.mnDuree ? 'Temps restant' : 'Temps écoulé'}">0:00</p>
      ${U.mnDuree ? `<p class="mn-duree" id="mn-duree">sur ${dureeTexte(c.duree)}</p>` : ''}
      <div class="p-bas">
        <button type="button" class="bouton citron" data-m="fait">C'est fait</button>
        ${c.mini && !mini ? '<button type="button" class="bouton voile" data-m="mini">Fait en version mini</button>' : ''}
        <button type="button" class="lien" data-m="arreter">Arrêter pour l'instant</button>
      </div></div>`;
    if (!MN.open) MN.showModal();
    MN.querySelector('[data-m="fait"]').focus();
    tic();
    clearInterval(U.tic);
    U.tic = setInterval(tic, 1000);
  }
  const chrono = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${deux(m)}:${deux(s % 60)}` : `${m}:${deux(s % 60)}`; };
  function tic() {
    const t = $('#mn-temps');
    if (!t || !S.enCours) return;
    const s = Math.max(0, Math.floor((Date.now() - S.enCours.debut) / 1000));
    if (!U.mnDuree) { t.textContent = chrono(s); return; }
    const reste = U.mnDuree - s;
    if (reste > 0) { t.textContent = chrono(reste); return; }
    // La durée est passée : on le dit une fois (son doux si l'app est ouverte), le temps en plus continue de compter
    t.textContent = '+' + chrono(-reste);
    t.setAttribute('aria-label', 'Temps en plus');
    const d = $('#mn-duree');
    if (d && !d.classList.contains('fini')) {
      d.classList.add('fini'); d.setAttribute('role', 'status');
      d.textContent = 'Le temps prévu est passé. Tu peux t\'arrêter, ou continuer.';
      if (Date.now() - S.enCours.debut - U.mnDuree * 1000 < 5000) carillon();
    }
  }
  // Un petit carillon, joué seulement si ARISE est ouverte à ce moment-là
  function carillon() {
    try {
      const a = U.audio; if (!a) return;
      [0, .22].forEach((d, i) => {
        const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + d;
        o.frequency.value = i ? 1046.5 : 784; o.type = 'sine';
        g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.25, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + .9);
        o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + 1);
      });
    } catch (e) { /* pas de son */ }
  }
  MN.addEventListener('click', e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const c = S.enCours && (S.jours[S.enCours.k] || { choses: [] }).choses.find(x => x.id === S.enCours.id);
    const a = b.dataset.m;
    if (a === 'arreter') { S.enCours = null; sauver(); MN.close(); return; }
    if (!c) { MN.close(); return; }
    const j = S.jours[S.enCours.k];
    marquer(c, a === 'mini' || enMini(j, c) ? 'mini' : 'fait');
    MN.close();
    const reste = ordre(jour()).length;
    dire(a === 'mini' || c.etat === 'mini' ? `Fait en mini. Ça compte.${reste ? ' Voici la suite.' : ''}` : `C'est fait.${reste ? ' Voici la suite.' : ''}`);
  });
  MN.addEventListener('close', () => { clearInterval(U.tic); render(); });
  MN.addEventListener('cancel', e => { e.preventDefault(); });
  // Glisser dans la journée : les choses sans heure prennent l'ordre choisi ; celles qui ont une heure gardent leur place
  GLISSER.journee = ids => {
    const j = jour();
    if (!j) return;
    const rangs = j.choses.map((c, i) => ids.includes(c.id) ? i : -1).filter(i => i >= 0);
    const neuves = ids.map(x => j.choses.find(c => c.id === x));
    const choses = [...j.choses];
    rangs.forEach((r, n) => { choses[r] = neuves[n]; });
    j.choses = choses; j.ordreMain = true;
    sauver(); render(); feuilleJournee();
    dire('Ordre changé. ARISE suit le tien.');
  };
  // Balayer dans la journée : supprimer une chose (avec Annuler)
  BALAYER.journee = idc => {
    const j = jour(), p = photo(), c = j && j.choses.find(x => x.id === idc);
    if (!c) return;
    j.choses = j.choses.filter(x => x !== c);
    if (S.enCours && S.enCours.id === idc) S.enCours = null;
    sauver(); render(); if (FE.open) feuilleJournee();
    dire(`« ${c.nom} » supprimée.`, () => { retablir(p, 'Remise dans ta journée.'); if (FE.open) feuilleJournee(); });
  };
