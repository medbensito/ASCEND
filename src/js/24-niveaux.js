  // ---------- Niveaux et looks ----------
  // Dix niveaux (CONFIG.paliers). Chaque niveau atteint débloque un look : la couleur d'accent de toute l'app et l'emblème.
  // S.look = null : on porte le look de son niveau ; sinon l'identifiant d'un niveau déjà atteint (S.niveauMax).
  // S.niveauFete = le dernier niveau fêté : un niveau perdu puis regagné n'est pas fêté deux fois.
  function lookActif() { return CONFIG.paliers.find((p, i) => p.id === S.look && i <= S.niveauMax) || palier(); }
  const degrade = p => `linear-gradient(135deg, ${p.c.map((c, i) => `${c} ${Math.round(i * 100 / (p.c.length - 1))}%`).join(', ')})`;
  let lookPose = null;
  function appliquerLook(force) {
    const p = force || lookActif();
    if (lookPose === p.id) return;
    lookPose = p.id;
    const st = document.documentElement.style;
    st.setProperty('--accent', p.encre || '#16151c');          // style Aube : l'accent est une encre profonde, posée sur l'ivoire
    st.setProperty('--accent-texte', p.encre || '#16151c');
    st.setProperty('--arc', p.arc);
  }

  const ND = $('#niveaux');
  function ouvrirNiveaux() { renderNiveaux(); if (!ND.open) ND.showModal(); }
  function renderNiveaux(focus) {
    const i = niveauIdx(), P = palier(), suiv = palierSuivant(), porte = lookActif();
    ND.querySelector('.f-icone').innerHTML = ICONE.croix;
    const pc = suiv ? Math.max(2, Math.round((S.points - P.seuil) / (suiv.seuil - P.seuil) * 100)) : 100;
    $('#n-corps').innerHTML = `
      <section class="carte n-tete" aria-label="Niveau ${i + 1}, ${P.nom}. ${nombre(S.points)} points${suiv ? `, encore ${nombre(suiv.seuil - S.points)} avant ${suiv.nom}` : ''}">
        <span class="n-embleme" style="--e:${P.encre || '#16151c'}" aria-hidden="true">${embleme(P.id)}</span>
        <div aria-hidden="true"><small>Niveau ${i + 1}${i <= DERNIER ? ` sur ${CONFIG.paliers.length}` : ''}</small><b>${P.nom}</b>
          <span class="barre-obj"><i style="width:${pc}%"></i></span>
          <span class="note">${suiv ? `Encore ${nombre(suiv.seuil - S.points)} pts avant ${suiv.nom}` : 'Le sommet. Tu y es.'}</span></div>
      </section>
      <label class="carte rang n-auto"><span><span>Suivre mon niveau<span class="sous">Le look change tout seul à chaque niveau</span></span></span><span class="interrupteur"><input type="checkbox" data-n-auto${S.look ? '' : ' checked'}><i></i></span></label>
      <div><span class="etiquette" id="n-looks">Tes looks</span>
      <div class="lignes" role="group" aria-labelledby="n-looks">${CONFIG.paliers.map((p, n) => {
        const ouvert = n <= S.niveauMax, mis = p.id === porte.id;
        return `<button type="button" class="carte n-ligne${ouvert ? '' : ' ferme'}${mis ? ' mis' : ''}" data-n-look="${p.id}" data-focus="nl${n}" aria-pressed="${mis}"${ouvert ? '' : ' aria-disabled="true"'}
          aria-label="Niveau ${n + 1}, ${p.nom}, look ${p.look}. ${ouvert ? (mis ? 'Porté' : 'Débloqué, toucher pour le porter') : `Verrouillé, à ${nombre(p.seuil)} points`}">
          <span class="n-embleme petit" style="--e:${p.encre || '#16151c'}" aria-hidden="true">${embleme(p.id)}</span>
          <span class="quoi" aria-hidden="true"><b>${p.nom}</b><small>Niveau ${n + 1} · ${nombre(p.seuil)} pts</small></span>
          <span class="n-look" aria-hidden="true"><i style="background:${degrade(p)}"></i>${p.look}</span>
          <span class="n-etat" aria-hidden="true">${mis ? ICONE.coche : ouvert ? '' : '🔒'}</span></button>`; }).join('')}</div></div>
      <p class="carte n-suite"><span aria-hidden="true">∞</span><span>Après Zénith, l'ascension continue : un niveau de plus tous les ${nombre(CONFIG.sansFin)} pts (Zénith II, III…).${i >= DERNIER ? ` Prochain : ${suiv.nom}, à ${nombre(suiv.seuil)} pts.` : ''}</span></p>
      <p class="note" style="text-align:center">Un niveau atteint reste débloqué, même si tes points redescendent.</p>`;
    if (focus) { const c = ND.querySelector(`[data-focus="${CSS.escape(focus)}"]`); if (c) c.focus(); }
  }
  ND.addEventListener('change', e => {
    if (!e.target.matches('[data-n-auto]')) return;
    S.look = e.target.checked ? null : lookActif().id;
    sauver(); appliquerLook(); renderNiveaux();
    ND.querySelector('[data-n-auto]').focus();
    dire(S.look ? `Tu gardes le look ${lookActif().look}, même en changeant de niveau.` : `Le look suit ton niveau : ${lookActif().look}.`);
  });
  ND.addEventListener('click', e => {
    const b = e.target.closest('[data-n-look]');
    if (!b) return;
    const n = CONFIG.paliers.findIndex(p => p.id === b.dataset.nLook), p = CONFIG.paliers[n];
    if (n > S.niveauMax) return dire(`🔒 ${p.nom} se débloque à ${nombre(p.seuil)} pts : encore ${nombre(p.seuil - S.points)}.`);
    S.look = p.id === palier().id ? null : p.id;
    sauver(); appliquerLook(); renderNiveaux(b.dataset.focus);
    dire(`Look ${p.look} porté.`);
  });
  ND.addEventListener('close', () => { U.garderDefilement = true; render(); });

  // ----- L'écran de célébration : à chaque niveau franchi, une fois
  const FD = $('#fete');
  function feterNiveau() {
    const i = niveauIdx();
    if (i <= S.niveauFete || i === 0) return;
    if (V.etat !== 'ouvert' || document.querySelector('dialog[open]')) return;      // on attend que l'écran soit libre
    const P = palierN(i), suiv = palierSuivant(), nouveaux = Math.min(i, DERNIER) - Math.min(S.niveauFete, DERNIER), garde = S.look && S.look !== P.id ? lookActif() : null;
    S.niveauFete = i; S.niveauMax = Math.max(S.niveauMax, i);
    ecrire();
    const faites = Object.keys(S.payes).filter(k => S.payes[k].type === 'tache' && S.payes[k].pts > 0).length;
    const jours = S.depuis ? ecart(S.depuis, aujourdhui()) + 1 : 0;
    appliquerLook(P);
    // Édition 39 : le niveau se franchit au sommet. La nuit, le grimpeur gravit la dernière pente, plante son drapeau,
    // et le logo s'allume en constellation au-dessus. Puis le titre, les chiffres, le look.
    const doux = matchMedia('(prefers-reduced-motion: reduce)').matches, c = P.c[P.c.length - 1], clair = P.c[1];
    const etoiles = Array.from({ length: 64 }, (_, k) => [(k * 83 + 17) % 390, (k * 53 + 11) % 620, k % 5 ? .8 : 1.4, (k % 11) * .33]).filter(e => e[1] < 46 || e[1] > 250)
      .map(e => `<circle class="som-scintille" cx="${e[0]}" cy="${e[1]}" r="${e[2]}" fill="#e6eaff" style="animation-delay:${e[3].toFixed(2)}s"/>`).join('');
    const crete = [[119, 317], [167, 276], [189, 294], [237, 243], [263, 269]];
    const voie = 'M134 632L150 604L166 566L180 530L190 498L195 472';
    const pts0 = Math.max(P.seuil - 60, S.points - 90, 0);
    const texte = nouveaux > 1 ? `Tu as franchi ${nombre(P.seuil)} points. Tes niveaux t'ont débloqué ${nouveaux} looks, jusqu'au look ${P.look}.`
      : nouveaux === 1 ? `Tu as franchi ${nombre(P.seuil)} points. Là-haut, le look ${P.look} s'allume.` : `Tu as franchi ${nombre(P.seuil)} points. Au-delà du sommet, tu continues de monter : le look ${P.look} te suit.`;
    const corps = FD.querySelector('#fe-corps');
    corps.className = 'fe-corps sommet' + (doux ? ' doux' : '');
    corps.style.cssText = `--som:${c};--som-clair:${clair};--som-arc:${P.arc}`;
    corps.innerHTML = `<div class="som">
      <svg class="som-ciel" viewBox="0 0 390 620" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${etoiles}</svg>
      <svg class="som-monts" viewBox="-220 380 830 464" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs><radialGradient id="som-aura"><stop offset="0" stop-color="${clair}" stop-opacity=".5"/><stop offset="1" stop-color="${clair}" stop-opacity="0"/></radialGradient>
          <linearGradient id="som-roc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2147"/><stop offset="1" stop-color="#070b1c"/></linearGradient></defs>
        <g transform="translate(0 -40)">
          <circle class="som-respire" cx="195" cy="470" r="170" fill="url(#som-aura)"/>
          <path d="M-220 604L-170 588L-120 604L-60 580L0 620L40 596L78 606L118 572L150 590L176 566L200 590L236 560L268 584L300 566L338 590L390 572L440 592L500 568L560 594L610 580V900H-220Z" fill="#1c2550"/>
          <path d="M-220 662L-150 646L-90 660L-30 642L0 666L34 648L70 660L104 636L130 652L160 634L240 640L270 626L310 648L350 634L390 648L440 662L500 640L560 658L610 646V900H-220Z" fill="#141b3d"/>
          <path d="M-220 830L-130 806L-60 784L0 760L30 720L60 700L96 664L130 618L158 566L178 516L195 470L214 512L240 560L272 606L312 646L352 676L390 690L450 702L520 724L610 736V900H-220Z" fill="url(#som-roc)"/>
          <path d="M96 664L130 618L158 566L178 516L195 470" fill="none" stroke="${clair}" stroke-opacity=".55" stroke-width="1.3"/>
          <path d="M195 470L214 512L240 560" fill="none" stroke="${clair}" stroke-opacity=".22"/>
          <path id="som-voie" class="som-trace" d="${voie}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <g class="som-plante"><path d="M195 470V440" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M195 440l18 6l-18 6Z" fill="${c}"/></g>
          <circle class="som-eclot" cx="195" cy="470" r="26" fill="none" stroke="${clair}" stroke-opacity=".6"/>
          <g class="som-grimpeur"${doux ? ' transform="translate(195 466)"' : ''}><circle r="9" fill="#26316a"/><circle r="6.5" fill="#fff" style="filter:drop-shadow(0 0 8px ${clair})"/>${doux ? '' : `<animateMotion dur="2.2s" begin=".3s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" path="${voie.replace('472', '466')}"/>`}</g>
        </g>
      </svg>
      <div class="som-haut">
        <p class="fe-sur som-entre" style="--d:2.4s">Niveau ${i + 1} · sommet atteint</p>
        <h2 id="fe-titre" class="som-entre" style="--d:2.55s">${P.nom}</h2>
        <p id="fe-texte" class="som-entre" style="--d:2.7s">${texte}</p>
        <svg class="som-constellation" viewBox="104 206 176 124" aria-hidden="true">
          <path class="som-trace-c" d="M${crete.map(q => q.join(' ')).join('L')}" fill="none" stroke="${clair}" stroke-opacity=".75" stroke-width="1.2" stroke-linejoin="round"/>
          ${crete.map((q, k) => `<circle class="som-allume" cx="${q[0]}" cy="${q[1]}" r="2.6" fill="#fff" style="animation-delay:${(2.5 + k * .18).toFixed(2)}s"/>`).join('')}
          <circle class="som-allume" cx="237" cy="222" r="4" fill="#fff" style="animation-delay:3.3s"/></svg>
      </div>
      <div class="som-bas">
        <ul class="fe-chiffres som-entre" style="--d:2.9s" aria-label="Ton chemin jusqu'ici">
          <li><b data-compte="${S.points}" data-de="${doux ? S.points : pts0}">${nombre(doux ? S.points : pts0)}</b><small>points</small></li>
          <li><b>${nombre(faites)}</b><small>${faites > 1 ? 'étapes faites' : 'étape faite'}</small></li>
          <li><b>${nombre(Math.max(S.meilleureSerie || 0, serie()))} j</b><small>meilleure série</small></li>
        </ul>
        <p class="fe-suite som-entre" style="--d:3s">${suiv.seuil > P.seuil ? `Prochain sommet : ${suiv.nom}, à ${nombre(suiv.seuil)} pts` : 'Tu es au plus haut sommet'}${jours > 1 ? ` · jour ${nombre(jours)} sur ASCEND` : ''}</p>
        <div class="fe-boutons som-entre" style="--d:3.05s">
          ${garde ? `<button type="button" class="bouton" data-fe="porter">Porter le look ${P.look}</button><button type="button" class="lien" data-fe="garder">Garder ${garde.look}</button>`
            : `<button type="button" class="bouton" data-fe="ok">Continuer</button>${nouveaux > 1 ? `<button type="button" class="lien" data-fe="looks">Voir mes looks</button>` : ''}`}
        </div>
      </div></div>`;
    // Les points montent jusqu'au total, pendant l'ascension
    const nb = corps.querySelector('[data-compte]');
    if (!doux) { const de = +nb.dataset.de, a = +nb.dataset.compte, t0 = performance.now() + 600;
      const pas = t => { const x = Math.max(0, Math.min(1, (t - t0) / 1600)); nb.textContent = nombre(de + (a - de) * (1 - Math.pow(1 - x, 3))); if (x < 1 && FD.open) requestAnimationFrame(pas); };
      requestAnimationFrame(pas); }
    FD.showModal();
    FD.querySelector('.bouton').focus();
  }
  FD.addEventListener('click', e => {
    const b = e.target.closest('[data-fe]');
    if (!b) return;
    if (b.dataset.fe === 'porter') { S.look = null; sauver(); }
    FD.close();
    if (b.dataset.fe === 'looks') ouvrirNiveaux();
  });
  FD.addEventListener('close', () => { lookPose = null; appliquerLook(); U.garderDefilement = true; render(); });
  // Un gain peut tomber pendant qu'une feuille est ouverte : on fête dès qu'elle se ferme
  document.addEventListener('close', e => { if (e.target !== FD && e.target.tagName === 'DIALOG') setTimeout(feterNiveau, 500); }, true);
