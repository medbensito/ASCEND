  // ---------- Feuilles (iOS) et questions ----------
  const FE = $('#feuille'), FC = $('#f-cadre');
  // Ouvre une feuille : son contenu, et ses actions (data-f="nom" sur les boutons → actions.nom(form))
  function feuille(html, actions = {}, focus) {
    effacerToast();   // un nouveau contenu : l'ancien message ne doit pas cacher ses boutons
    FE._actions = actions;
    FC.innerHTML = html;
    if (!FE.open) FE.showModal();
    const f = (focus && FC.querySelector(focus)) || FC.querySelector('[autofocus]');
    if (f) f.focus();
  }
  const enTeteFeuille = (titre, idTitre = 'f-titre') => `<div class="f-haut"><h2 class="f-titre" id="${idTitre}">${titre}</h2>
    <button type="button" class="rond" data-f="fermer" aria-label="Fermer">${ICONE.croix}</button></div>`;
  FC.addEventListener('click', e => {
    const b = e.target.closest('[data-f]');
    if (!b || b.disabled) return;
    e.preventDefault();
    const a = b.dataset.f;
    if (a === 'fermer') { FE.close(); return; }
    const fn = FE._actions && FE._actions[a];
    if (fn) fn(b, FC);
  });
  FC.addEventListener('submit', e => {
    e.preventDefault();
    const fn = FE._actions && FE._actions.valider;
    if (fn) fn(null, FC);
  });
  // Fermer en touchant le voile, comme une feuille d'iOS
  FE.addEventListener('click', e => { if (e.target === FE) FE.close(); });
  FE.addEventListener('close', () => { FE._actions = null; if (U.apresFeuille) { const f = U.apresFeuille; U.apresFeuille = null; f(); } });

  // Une question avec des boutons ; la réponse revient dans une promesse
  const QD = $('#question');
  function demander(titre, texte, boutons) {
    return new Promise(resoudre => {
      $('#q-titre').textContent = titre;
      $('#q-texte').textContent = texte;
      $('#q-boutons').innerHTML = boutons.map((b, i) => `<button type="button" class="bouton ${b.classe || (i ? 'clair' : 'majorelle')}" data-q="${i}">${esc(b.texte)}</button>`).join('');
      QD._resoudre = v => { QD._resoudre = null; resoudre(v); };
      QD.showModal();
      QD.querySelector('[data-q="0"]').focus();
      QD.onclick = e => {
        const b = e.target.closest('[data-q]');
        if (e.target === QD) { QD.close(); return; }
        if (!b) return;
        const v = boutons[Number(b.dataset.q)].valeur;
        QD.close();
        if (QD._resoudre) QD._resoudre(v);
      };
      QD.onclose = () => { if (QD._resoudre) QD._resoudre(null); };
    });
  }
