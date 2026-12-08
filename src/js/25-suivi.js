  // ---------- Suivi : le PMO sans honte, tes plans, les réglages ----------
  function htmlSuivi() {
    const n = joursSansPMO(), m = ceMois(), best = meilleureSerie(), v = S.pmo.victoires;
    return `<h1 class="e-titre"><span class="gros chiffres">${n}</span>${n > 1 ? 'jours' : 'jour'} sans PMO.</h1>
      <p class="e-sous">${n === 0 && v ? `Le compteur repart. ${v > 1 ? `Tes ${v} victoires restent` : 'Ta victoire reste'}.` : 'Tu te compares à toi, et à personne d\'autre.'}</p>
      <div class="lignes">
        <div><span>Victoires<small>Envies surmontées. Elles restent, toujours.</small></span><span class="val chiffres">${v}</span></div>
        <div><span>Meilleure série</span><span class="val chiffres">${pluriel(best, 'jour')}</span></div>
        <div><span>Ce mois-ci</span><span class="val">${pluriel(m.victoires, 'victoire')} · ${pluriel(m.ecarts, 'écart')}</span></div>
      </div>
      <div class="suivi-actions"><button type="button" class="bouton clair petit" data-a="ecart">J'ai craqué</button></div>
      <h2 class="titre-groupe">Mes plans</h2>
      <div class="lignes">
        <button type="button" data-a="plan-pmo"><span>Après une envie<small>${esc(S.plans.pmo)}</small></span><span class="val">${ICONE.chevron}</span></button>
        <button type="button" data-a="plan-si"><span>Si… alors…<small>Si ${esc(S.plans.si)} alors ${esc(S.plans.alors)}</small></span><span class="val">${ICONE.chevron}</span></button>
        <button type="button" data-a="plan-ennui"><span>Quand je m'ennuie<small>${esc(S.plans.ennui.join(' · '))}</small></span><span class="val">${ICONE.chevron}</span></button>
        <button type="button" data-a="filtre"><span>Le filtre de l'iPhone<small>Bloquer les sites pour adultes, une fois pour toutes</small></span><span class="val">${ICONE.chevron}</span></button>
      </div>
      <h2 class="titre-groupe">Réglages</h2>
      <div class="lignes">
        <button type="button" data-a="r-prenom"><span>Prénom</span><span class="val">${esc(S.prenom) || 'Ajouter'} ${ICONE.chevron}</span></button>
        <button type="button" data-a="r-heures"><span>Le soir et le coucher</span><span class="val chiffres">${hhmm(S.reglages.soir)} · ${hhmm(S.reglages.coucher)} ${ICONE.chevron}</span></button>
        <button type="button" data-a="r-depuis"><span>Sans PMO depuis le</span><span class="val">${esc(dateCourteTexte(S.pmo.depuis))} ${ICONE.chevron}</span></button>
        <button type="button" data-a="r-rappels"><span>Rappels</span><span class="val">${S.rappels.actif ? 'Activés' : 'Coupés'} ${ICONE.chevron}</span></button>
        <button type="button" data-a="r-coffre"><span>Sauvegarde chiffrée</span><span class="val">${S.coffre.actif ? 'Active' : 'Coupée'} ${ICONE.chevron}</span></button>
        <button type="button" data-a="r-verrou"><span>${IOS ? 'Verrou Face ID' : 'Verrou'}</span><span class="val">${V.conf.actif ? 'Actif' : 'Coupé'} ${ICONE.chevron}</span></button>
      </div>
      <div class="lignes"><button type="button" class="ligne-danger" data-a="r-reinit"><span>Réinitialiser ARISE</span></button></div>
      <p class="note pied">ARISE · édition ${EDITION}. Tes données restent sur ce téléphone.</p>`;
  }
  const dateCourteTexte = t => { const d = new Date(t); return `${d.getDate()} ${MOIS[d.getMonth()].slice(0, 4)}${MOIS[d.getMonth()].length > 4 ? '.' : ''} ${d.getFullYear()}`; };

  function feuilleTexte(titre, note, champs, enregistrer) {
    feuille(`${enTeteFeuille(titre)}${note ? `<p class="f-note">${note}</p>` : ''}${champs}
      <p class="f-erreur" id="f-erreur" role="alert"></p>
      <div class="f-actions"><button type="submit" class="bouton majorelle">Enregistrer</button></div>`, {
      valider: () => { if (enregistrer() !== false) { sauver(); FE.close(); render(); } }
    }, 'input, textarea');
  }
  const ACTIONS_SUIVI = {
    'plan-pmo': () => feuilleTexte('Après une envie', 'Ce que tu fais après la vague. Prépare-le maintenant, à froid.',
      `<label class="champ">Mon action de rechange<input id="r-v" maxlength="90" value="${esc(S.plans.pmo)}"></label>
       <div class="idees">${['Sortir marcher 10 minutes.', 'Prendre une douche.', 'Faire 20 pompes.', 'Appeler quelqu\'un de confiance.', 'Quitter la chambre.'].map(t => `<button type="button" data-f="idee">${esc(t)}</button>`).join('')}</div>`,
      () => { const t = $('#r-v').value.trim(); if (!t) { $('#f-erreur').textContent = 'Écris une action, même petite.'; return false; } S.plans.pmo = t; }),
    'plan-si': () => feuilleTexte('Si… alors…', 'Un plan préparé pour un moment à risque.',
      `<label class="champ">Si<input id="r-si" maxlength="90" value="${esc(S.plans.si)}"></label><label class="champ">alors<input id="r-alors" maxlength="90" value="${esc(S.plans.alors)}"></label>`,
      () => { const a = $('#r-si').value.trim(), b = $('#r-alors').value.trim(); if (!a || !b) { $('#f-erreur').textContent = 'Remplis les deux parties.'; return false; } S.plans.si = a; S.plans.alors = b; }),
    'plan-ennui': () => feuilleTexte('Quand je m\'ennuie', 'Une idée par ligne. SOS en tire une au hasard.',
      `<label class="champ">Mes idées<textarea id="r-v" rows="5">${esc(S.plans.ennui.join('\n'))}</textarea></label>`,
      () => { const l = $('#r-v').value.split('\n').map(t => t.trim()).filter(Boolean).slice(0, 12); if (!l.length) { $('#f-erreur').textContent = 'Garde au moins une idée.'; return false; } S.plans.ennui = l; }),
    'r-prenom': () => feuilleTexte('Ton prénom', 'Pour te dire bonjour le matin et bonsoir le soir.',
      `<label class="champ">Prénom<input id="r-v" maxlength="30" value="${esc(S.prenom)}" autocomplete="given-name"></label>`,
      () => { S.prenom = $('#r-v').value.trim(); }),
    'r-heures': () => feuilleTexte('Le soir et le coucher', 'Le bilan du soir apparaît à partir de son heure. Après l\'heure du coucher, ARISE devient sombre : SOS et Bonne nuit seulement.',
      `<div class="deux-champs"><label class="champ">Le soir<input id="r-soir" type="time" value="${versHeure(S.reglages.soir)}"></label>
       <label class="champ">Le coucher<input id="r-coucher" type="time" value="${versHeure(S.reglages.coucher)}"></label></div>`,
      () => { const a = versMin($('#r-soir').value), b = versMin($('#r-coucher').value); if (a == null || b == null) { $('#f-erreur').textContent = 'Choisis les deux heures.'; return false; } S.reglages.soir = a; S.reglages.coucher = b; }),
    'r-depuis': () => feuilleTexte('Sans PMO depuis le', 'Si tu avais déjà commencé avant ARISE, mets la date de départ. Tes victoires ne changent pas.',
      `<label class="champ">Date<input id="r-v" type="date" value="${dk(new Date(S.pmo.depuis))}" max="${dk(maintenant())}"></label>`,
      () => { const v = $('#r-v').value; if (!v) { $('#f-erreur').textContent = 'Choisis une date.'; return false; } const t = parse(v).getTime(); if (t > Date.now()) { $('#f-erreur').textContent = 'Choisis une date passée.'; return false; } S.pmo.depuis = t; }),
    filtre: () => feuille(`${enTeteFeuille('Le filtre de l\'iPhone')}
      <p class="f-note">ARISE ne peut pas bloquer d'autres sites. L'iPhone, si. À faire une fois, à froid, de préférence avec un code Temps d'écran que tu ne connais pas par cœur.</p>
      <ol class="etapes"><li>Ouvre Réglages, puis Temps d'écran.</li><li>Contenu et confidentialité : active-le.</li>
        <li>Contenu de l'App Store, multimédia, web et jeux, puis Contenu web.</li><li>Choisis « Limiter les sites pour adultes ».</li></ol>
      <p class="note">Les noms peuvent changer un peu selon la version d'iOS.</p>
      <div class="f-actions"><button type="button" class="bouton majorelle" data-f="fermer">C'est fait</button></div>`),
    'r-rappels': () => ouvrirRappels(),
    'r-reinit': () => reinitialiser(),
    'r-coffre': () => ouvrirCoffreReglage(),
    'r-verrou': () => ouvrirVerrouReglage()
  };
  // Les idées remplissent le champ
  FC.addEventListener('click', e => { const b = e.target.closest('[data-f="idee"]'); if (b && !b.dataset.i && $('#r-v')) { $('#r-v').value = b.textContent; $('#r-v').focus(); } });
  // Réinitialiser : tout repart de zéro sur ce téléphone ; le verrou, les rappels et la sauvegarde chiffrée restent comme ils sont
  async function reinitialiser() {
    const choix = await demander('Réinitialiser ARISE ?',
      'Tes journées, tes SOS, tes victoires, tes écarts, tes plans, ton prénom et tes heures seront effacés de ce téléphone. Le verrou, les rappels et la sauvegarde chiffrée restent comme ils sont.',
      [{ texte: 'Tout effacer', valeur: 'oui', classe: 'danger' }, { texte: 'Annuler', valeur: null, classe: 'clair' }]);
    if (choix !== 'oui') return;
    const p = photo(), garde = { rappels: S.rappels, coffre: S.coffre };
    S = completer(Object.assign(vide(), garde));
    U.ecran = null; U.sos = null;
    sauver(); render();
    window.scrollTo(0, 0);
    dire('ARISE est remise à zéro.', () => retablir(p, 'Tout est revenu.'));
  }
