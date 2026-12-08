  // ---------- SOS : laisser passer la vague ----------
  const SD = $('#sos');
  const QUOI = {
    pmo: { nom: 'Une envie de PMO', court: 'Envie de PMO' },
    deborde: { nom: 'Je déborde', court: 'Je déborde' },
    ennui: { nom: 'Je m\'ennuie', court: 'L\'ennui' },
    mal: { nom: 'Ça va mal', court: 'Ça va mal' }
  };
  function ouvrirSOS() {
    U.sos = { etape: 'quoi', quoi: null, avant: null, apres: null, debut: null };
    renderSOS();
    if (!SD.open) SD.showModal();
    const f = SD.querySelector('[data-s]'); if (f) f.focus();
  }
  // Le plan préparé à l'avance, selon ce qui se passe (la nuit : le téléphone sort de la chambre)
  function planSOS(quoi) {
    if (estNuit()) return { texte: 'Pose le téléphone hors de la chambre.', suite: 'Puis reviens te coucher.' };
    if (quoi === 'pmo') return { texte: S.plans.pmo, suite: 'C\'est ton plan.' };
    if (quoi === 'deborde') return { texte: 'Une seule chose pour le reste de la journée.', suite: 'ARISE cache le reste.' };
    if (quoi === 'ennui') { const l = S.plans.ennui; return { texte: l[Math.floor(Math.random() * l.length)] + '.', suite: 'Une idée de ta liste « quand je m\'ennuie ».' }; }
    return { texte: S.plans.mal, suite: 'Ça passe aussi.' };
  }
  function echelle(nom, val) {
    return `<div class="echelle" role="group" aria-label="${nom}">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-s="note" data-v="${i + 1}" aria-pressed="${val === i + 1}">${i + 1}</button>`).join('')}</div>
      <div class="echelle-bornes" aria-hidden="true"><span>1 · à peine</span><span>10 · très fort</span></div>`;
  }
  function renderSOS() {
    const s = U.sos, fermer = `<button type="button" class="rond" data-s="fermer" aria-label="Fermer le SOS">${ICONE.croix}</button>`;
    let h;
    SD.classList.remove('vague');
    if (s.etape === 'quoi') {
      h = `<div class="p-haut">${fermer}<span>SOS</span></div>
        <h2 class="p-titre" id="s-titre">Qu'est-ce qui se passe&nbsp;?</h2>
        <p class="p-sous">Pas besoin d'expliquer. Choisis, on s'en occupe.</p>
        <div class="choix-sos">${Object.entries(QUOI).map(([k, q]) => `<button type="button" data-s="quoi" data-v="${k}">${q.nom}${ICONE.chevron}</button>`).join('')}</div>`;
    } else if (s.etape === 'avant') {
      h = `<div class="p-haut">${fermer}<span>${QUOI[s.quoi].court}</span></div>
        <h2 class="p-titre" id="s-titre">Ça monte à combien&nbsp;?</h2>
        <p class="p-sous">De 1 à 10, là, maintenant.</p>
        ${echelle('De 1 à 10', s.avant)}
        <div class="p-bas"><button type="button" class="bouton citron" data-s="vague"${s.avant ? '' : ' disabled'}>Laisser passer la vague</button></div>`;
    } else if (s.etape === 'vague') {
      SD.classList.add('vague');
      h = `<div class="eau" aria-hidden="true"></div>
        <div class="p-haut">${fermer}<span>${QUOI[s.quoi].court} · <b class="chiffres">${s.avant} sur 10</b></span></div>
        <h2 class="p-titre" id="s-titre">Laisse passer<br>la vague.</h2>
        <p class="p-sous">Une envie monte, culmine, puis redescend. Respire avec l'eau&nbsp;: elle monte, tu inspires.</p>
        <div class="souffle"><span class="souffle-mot" aria-hidden="true"><span class="inspire">Inspire</span><span class="expire">Expire</span></span>
          <span class="reste" id="s-reste" role="timer" aria-label="Temps restant">${minSec(VAGUE)}</span></div>
        <div class="p-bas"><p class="plan" id="s-fin" aria-live="polite"></p>
          <button type="button" class="bouton citron" data-s="apres" id="s-suite">C'est passé</button></div>`;
    } else if (s.etape === 'apres') {
      const p = planSOS(s.quoi);
      h = `<div class="p-haut">${fermer}<span>${QUOI[s.quoi].court} · avant <b class="chiffres">${s.avant} sur 10</b></span></div>
        <h2 class="p-titre" id="s-titre">Et maintenant&nbsp;?</h2>
        <p class="p-sous">De 1 à 10. Même si ça n'a pas bougé, tu as tenu 90 secondes.</p>
        ${echelle('De 1 à 10, maintenant', s.apres)}
        <div class="p-bas"><p class="plan">Ensuite&nbsp;: ${esc(p.texte)} <span>${esc(p.suite)}</span></p>
          ${s.quoi === 'pmo' ? `<button type="button" class="bouton citron" data-s="tenu">J'ai tenu</button>
            <button type="button" class="lien" data-s="craque">J'ai craqué</button>`
            : `<button type="button" class="bouton citron" data-s="tenu">${s.quoi === 'deborde' ? 'Garder une seule chose' : 'Ça va mieux'}</button>
            <button type="button" class="lien" data-s="fermer">Fermer</button>`}</div>`;
    }
    SD.innerHTML = `<div class="p-cadre">${h}</div>`;
    if (s.etape === 'vague') lancerVague();
  }
  const minSec = s => `${Math.floor(s / 60)}:${deux(s % 60)}`;
  function lancerVague() {
    clearInterval(U.vague);
    U.sos.debut = Date.now();
    U.vague = setInterval(() => {
      const r = Math.max(0, VAGUE - Math.floor((Date.now() - U.sos.debut) / 1000)), el = $('#s-reste');
      if (!el) { clearInterval(U.vague); return; }
      el.textContent = minSec(r);
      if (!r) { clearInterval(U.vague); $('#s-fin').textContent = 'La vague est passée.'; }
    }, 500);
  }
  function noterSOS(issue) {
    const s = U.sos;
    S.sos.push({ le: Date.now(), quoi: s.quoi, avant: s.avant, apres: s.apres, issue, nuit: estNuit() });
  }
  SD.addEventListener('click', e => {
    const b = e.target.closest('[data-s]');
    if (!b || b.disabled) return;
    const s = U.sos, a = b.dataset.s;
    if (a === 'fermer') {
      if (s.etape !== 'quoi') { noterSOS(null); sauver(); }
      SD.close(); return;
    }
    if (a === 'quoi') { s.quoi = b.dataset.v; s.etape = 'avant'; renderSOS(); SD.querySelector('[data-s="note"]').focus(); return; }
    if (a === 'note') {
      const v = Number(b.dataset.v);
      if (s.etape === 'avant') s.avant = v; else s.apres = v;
      renderSOS();
      const r = SD.querySelector(`[data-s="note"][data-v="${v}"]`); if (r) r.focus();
      return;
    }
    if (a === 'vague') { s.etape = 'vague'; renderSOS(); $('#s-suite').focus(); return; }
    if (a === 'apres') { clearInterval(U.vague); s.etape = 'apres'; renderSOS(); SD.querySelector('[data-s="note"]').focus(); return; }
    if (a === 'tenu') {
      noterSOS('tenu');
      if (s.quoi === 'pmo') noterVictoire();
      if (s.quoi === 'deborde') { const j = jour(); if (j) j.reduite = true; }
      sauver();
      SD.close();
      dire(s.quoi === 'pmo' ? `Une victoire de plus. Ça fait ${S.pmo.victoires}.` : s.quoi === 'deborde' ? 'Une seule chose. Le reste attend.' : 'Bien joué.');
      return;
    }
    if (a === 'craque') { noterSOS('craque'); sauver(); SD.close(); allerA('ecart'); }
  });
  SD.addEventListener('close', () => { clearInterval(U.vague); render(); });
