  // ---------- Quel écran ----------
  // Sans choix de l'utilisateur, l'app décide : la nuit après le coucher, le matin tant que la liste n'est pas faite, sinon Maintenant.
  function ecranAuto() {
    if (estNuit()) return 'nuit';
    if (!jourOuvert()) return 'matin';
    return 'maintenant';
  }
  const ECRANS = {
    matin: { html: htmlMatin, fond: 'clair', onglets: true, cls: 'matin' },
    maintenant: { html: htmlMaintenant, fond: 'majorelle', onglets: true, cls: 'maintenant' },
    suivi: { html: htmlSuivi, fond: 'clair', onglets: true, cls: 'suivi' },
    ecart: { html: htmlEcart, fond: 'clair', onglets: false, cls: 'ecart' },
    soir: { html: htmlSoir, fond: 'encre', onglets: false, cls: 'soir' },
    nuit: { html: htmlNuit, fond: 'encre', onglets: false, cls: 'nuit' }
  };
  function ecranCourant() {
    const auto = ecranAuto();
    if (auto === 'nuit' && U.ecran !== 'ecart') return 'nuit';      // la nuit : SOS et Bonne nuit seulement
    return U.ecran || auto;
  }
  function render() {
    const nom = ecranCourant(), E = ECRANS[nom];
    if (nom === 'maintenant' || nom === 'soir') nouveauJour();
    U.sombre = estSoir() || E.fond === 'encre';
    fond(E.fond, U.sombre);
    ECRAN.className = `ecran ${E.cls}${E.onglets ? '' : ' sans-onglets'}`;
    document.documentElement.classList.toggle('sans-onglets', !E.onglets || nom === 'soir' || nom === 'nuit');
    document.documentElement.classList.toggle('ecran-nuit', nom === 'nuit');
    ECRAN.innerHTML = E.html();
    ECRAN.dataset.ecran = nom;
    renderOnglets(nom, E);
    U.affiche = nom;
    U.soirAffiche = estSoir();
  }
  function renderOnglets(nom, E) {
    const O = $('#onglets');
    const sos = `<button type="button" class="o-sos" data-a="sos" aria-label="SOS : une envie, j'ai besoin d'aide">SOS</button>`;
    if (nom === 'soir' || nom === 'nuit') {
      // Le bouton SOS rejoint la rangée du bas, à côté de « Bonne nuit »
      O.hidden = true;
      const bas = ECRAN.querySelector('.bas-de-page');
      if (bas) bas.insertAdjacentHTML('beforeend', sos);
      return;
    }
    O.hidden = !E.onglets;
    if (!E.onglets) { O.innerHTML = ''; return; }
    const onglet = (id, nomO, icone) => `<button type="button" class="onglet" data-a="onglet" data-v="${id}"${(id === 'suivi') === (nom === 'suivi') ? ' aria-current="page"' : ''}>${icone}${nomO}</button>`;
    O.innerHTML = `<div class="o-pilule">${onglet('maintenant', 'Maintenant', ICONE.maintenant)}${onglet('suivi', 'Suivi', ICONE.suivi)}</div>${sos}`;
  }
  function allerA(nom) {
    effacerToast();
    U.ecran = nom;
    render();
    window.scrollTo(0, 0);
    ECRAN.focus({ preventScroll: true });
  }

  // ---------- Les gestes : un seul écouteur par sorte d'événement ----------
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled || !(ECRAN.contains(b) || $('#onglets').contains(b))) return;
    const a = b.dataset.a, c = b.dataset.id ? trouverChose(b.dataset.id) : null;
    switch (a) {
      case 'sos': ouvrirSOS(); break;
      case 'onglet': allerA(b.dataset.v === 'suivi' ? 'suivi' : null); break;
      case 'suivi': allerA('suivi'); break;
      case 'retour': allerA(null); break;
      case 'soir': allerA('soir'); break;
      case 'ecart': allerA('ecart'); break;
      case 'commencer': if (c) commencer(c); break;
      case 'trop-dur': if (c) tropDur(c); break;
      case 'energie': if (c) pasDEnergie(c); break;
      case 'plus-tard': if (c) plusTard(c); break;
      case 'journee': feuilleJournee(); break;
      case 'toute-journee': { const j = jour(); if (j) { j.reduite = false; sauver(); render(); } break; }
      case 'ajouter': feuilleAjout(); break;
      case 'monter': {
        const j = nouveauJour(), i = j.choses.findIndex(x => x.id === b.dataset.id);
        if (i > 0) { [j.choses[i - 1], j.choses[i]] = [j.choses[i], j.choses[i - 1]]; sauver(); render(); const r = ECRAN.querySelector(`[data-a="monter"][data-id="${b.dataset.id}"]`) || ECRAN.querySelector(`[data-a="retirer"][data-id="${b.dataset.id}"]`); if (r) r.focus(); }
        break;
      }
      case 'retirer': {
        const j = nouveauJour(), p = photo(), retiree = j.choses.find(x => x.id === b.dataset.id);
        j.choses = j.choses.filter(x => x.id !== b.dataset.id);
        sauver(); render(); const f = $('#c-nom'); if (f) f.focus();
        if (retiree) dire(`« ${retiree.nom} » retirée.`, () => retablir(p, 'Remise dans la liste.'));
        break;
      }
      case 'partir': matinPartir(); break;
      case 'garder': if (c) { c.etat = c.etat === 'demain' ? null : 'demain'; sauver(); render(); const r = ECRAN.querySelector(`[data-a="garder"][data-id="${c.id}"]`); if (r) r.focus(); } break;
      case 'laisser': if (c) { const p = photo(); c.etat = 'parti'; sauver(); render(); dire(`« ${c.nom} » est parti. Ce n'est pas grave.`, () => retablir(p)); } break;
      case 'demain': feuilleDemain(); break;
      case 'bonne-nuit': {
        effacerToast(); const j = nouveauJour(); j.bonneNuit = true; j.debout = false; sauver(); U.ecran = null; render();
        break;
      }
      case 'debout': {
        const j = nouveauJour(); j.bonneNuit = false; j.debout = true; sauver(); allerA(null);
        break;
      }
      case 'dormir': {
        const v = document.createElement('button');
        v.type = 'button'; v.className = 'nuit-fin'; v.textContent = 'À demain.';
        v.addEventListener('click', () => v.remove());
        document.body.appendChild(v); v.focus();
        break;
      }
      default: { const f = ACTIONS_SUIVI[a]; if (f) f(); }
    }
  });
  ECRAN.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.a === 'energie-matin') { nouveauJour().energie = t.value; sauver(); }
    if (t.dataset.a === 'telephone') { nouveauJour().telephone = t.checked; sauver(); if (t.checked) dire('Bien. La chambre est pour dormir.'); }
  });
  ECRAN.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'm-ajout') matinAjouter(e.target);
    if (e.target.id === 'ecart') validerEcart();
  });

  // ---------- Le cadre de l'iPhone ----------
  // iOS 27 dessine l'app de l'écran d'accueil sous la barre d'état mais arrête la page une barre d'état trop tôt en bas
  // (WebKit 313800) : la bande perdue cache déjà la barre d'accueil, la barre d'onglets descend d'autant.
  const RACINE = document.documentElement;
  function bordsReels() {
    const sonde = document.createElement('div');
    sonde.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
    document.body.appendChild(sonde);
    const cs = getComputedStyle(sonde), r = { haut: Math.round(parseFloat(cs.paddingTop)) || 0, bas: Math.round(parseFloat(cs.paddingBottom)) || 0 };
    sonde.remove();
    return r;
  }
  function cadrer() {
    const st = RACINE.style, app = installee();
    RACINE.classList.toggle('app-ecran', app);
    st.removeProperty('--bas-sur');
    const b = bordsReels(), debout = innerHeight > innerWidth, manque = Math.round(screen.height - innerHeight);
    const court = app && debout && b.haut > 0 && manque > 10 && manque < 120;
    RACINE.classList.toggle('ecran-court', court);
    if (court) st.setProperty('--bas-sur', Math.max(0, b.bas - manque) + 'px');
  }
  window.addEventListener('resize', cadrer);

  // Les modales bloquent le défilement de la page dessous
  const MODALES = $$('dialog');
  const majModal = () => RACINE.classList.toggle('ouvert-modal', MODALES.some(d => d.open));
  MODALES.forEach(d => { new MutationObserver(majModal).observe(d, { attributes: true, attributeFilter: ['open'] }); });

  // Le temps passe : le soir arrive, la nuit tombe, un nouveau jour commence. On redessine quand rien n'est en cours.
  function rafraichir() {
    if (MODALES.some(d => d.open)) return;
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    const k = aujourdhui();
    if (k !== U.jourAffiche) { U.jourAffiche = k; U.ecran = null; nettoyer(); }
    if (ecranCourant() !== U.affiche || U.affiche === 'maintenant' || estSoir() !== !!U.soirAffiche) render();
  }
  setInterval(rafraichir, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { rafraichir(); synchroniser(); } });

  // ---------- Démarrage ----------
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  U.jourAffiche = aujourdhui();
  nettoyer();
  cadrer();
  render();
  if (S.enCours && S.enCours.k === aujourdhui()) ouvrirMinuteur();
  if (V.conf.actif) verrouiller(true);
  if (erreurStockage) dire('Attention : le téléphone refuse d\'enregistrer. Libère de la place.');
  serviceRappels().then(() => { synchroniser(); if (S.coffre.actif) setTimeout(() => envoyerCoffre(), 5000); });
  ecrire();
  window.arise = { version: VERSION, edition: EDITION };
})();
