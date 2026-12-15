  // ---------- Le matin : 3 à 5 choses, l'énergie en un toucher ----------
  const ENERGIES = [['basse', 'Basse'], ['moyenne', 'Moyenne'], ['haute', 'Haute']];
  function htmlMatin() {
    const j = nouveauJour(), n = j.choses.length, plein = n >= MAX_CHOSES;
    const salut = S.prenom ? `Bonjour, ${esc(S.prenom)}.` : 'Bonjour.';
    const items = j.choses.map((c, i) => `<li class="chose" data-id="${c.id}"><div class="b-contenu">
        <span class="chose-num chiffres" aria-hidden="true">${i + 1}</span>
        <button type="button" class="chose-quoi" data-a="modifier" data-id="${c.id}" aria-label="Modifier ${esc(c.nom)}"><b>${esc(c.nom)}</b><small>${esc([c.heure != null ? hhmm(c.heure) : '', c.duree ? dureeTexte(c.duree) : '', c.pas, c.mini ? 'mini : ' + c.mini : ''].filter(Boolean).join(' · '))}</small></button>
        ${n > 1 ? poignee(c, `numéro ${i + 1} sur ${n}`) : ''}
        <button type="button" class="rond" data-a="retirer" data-id="${c.id}" aria-label="Retirer ${esc(c.nom)}">${ICONE.croix}</button>
      </div>${boutonSuppr(c)}</li>`).join('');
    return `<div class="e-haut"><span class="note">${esc(cap(jourLong(aujourdhui())))}</span></div>
      <h1 class="e-titre">${salut}<br>Qu'est-ce qui compte aujourd'hui&nbsp;?</h1>
      <p class="e-sous">Trois à cinq choses. Mets la plus importante en premier : ARISE s'occupe du reste.</p>
      <fieldset class="groupe bloc"><legend>Ton énergie ce matin</legend>
        <div class="segments">${ENERGIES.map(([v, t]) => `<label><input type="radio" name="energie" value="${v}" data-a="energie-matin"${(j.energie || 'moyenne') === v ? ' checked' : ''}>${t}</label>`).join('')}</div>
      </fieldset>
      ${n ? `<div class="bloc"><h2 class="etiquette">Aujourd'hui <span class="chiffres">(${n} sur ${MAX_CHOSES})</span></h2><ol class="liste-choses" data-glisser="matin" data-balayer="matin">${items}</ol></div>` : ''}
      ${plein ? '<p class="note bloc">Cinq au plus. Le reste attendra demain.</p>' : `<form class="ajout bloc" id="m-ajout" novalidate aria-label="Ajouter une chose">
        ${champsChose()}
        <p class="f-erreur" id="m-erreur" role="alert"></p>
        <button type="submit" class="bouton majorelle petit">Ajouter</button></form>`}
      <div class="matin-bas${n ? ' colle' : ''}">
        ${n && n < 3 ? '<p class="note simple">Une ou deux choses, c\'est bien aussi.</p>' : ''}
        <button type="button" class="bouton majorelle" data-a="partir"${n ? '' : ' disabled'}>C'est parti ${ICONE.fleche}</button>
      </div>`;
  }
  function matinAjouter(form) {
    const j = nouveauJour();
    if (j.choses.length >= MAX_CHOSES) return;
    const c = lireChose(form);
    if (!c) return;
    j.choses.push(c);
    sauver(); render();
    const champ = $('#c-nom'); if (champ) champ.focus();
    dire(j.choses.length >= MAX_CHOSES ? 'Cinq choses. C\'est complet.' : 'Ajoutée.');
  }
  function matinPartir() {
    const j = nouveauJour();
    if (!j.choses.length) return;
    effacerToast();
    if (!j.energie) j.energie = 'moyenne';
    j.ouvert = true;
    if (S.demain && S.demain.pour <= aujourdhui()) S.demain = null;
    sauver();
    render();
    window.scrollTo(0, 0);
    ECRAN.focus({ preventScroll: true });
  }
  // Glisser au matin : l'ordre de la liste, c'est l'importance
  GLISSER.matin = ids => {
    const j = nouveauJour();
    j.choses = ids.map(x => j.choses.find(c => c.id === x)).filter(Boolean).concat(j.choses.filter(c => !ids.includes(c.id)));
    sauver(); render();
  };
  // Balayer au matin : comme la croix
  BALAYER.matin = idc => {
    const j = nouveauJour(), p = photo(), c = j.choses.find(x => x.id === idc);
    if (!c) return;
    j.choses = j.choses.filter(x => x !== c);
    sauver(); render();
    dire(`« ${c.nom} » supprimée.`, () => retablir(p, 'Remise dans la liste.'));
  };
