  // ---------- SOS : laisser passer la vague ----------
  // Un toucher pour dire ce qui se passe, et la vague démarre. Pas de note à donner : rien à décider en pleine envie.
  const SD = $('#sos');
  const QUOI = {
    pmo: { nom: 'Une envie de PMO', court: 'Envie de PMO' },
    deborde: { nom: 'Je déborde', court: 'Je déborde' },
    ennui: { nom: 'Je m\'ennuie', court: 'L\'ennui' },
    mal: { nom: 'Ça va mal', court: 'Ça va mal' }
  };
  function ouvrirSOS() {
    U.sos = { etape: 'quoi', quoi: null, fini: false, debut: null, plan: null };
    renderSOS();
    if (!SD.open) SD.showModal();
    const f = SD.querySelector('[data-s]'); if (f) f.focus();
  }
  // Le plan préparé à l'avance, selon ce qui se passe (la nuit : le téléphone sort de la chambre)
  function planSOS(quoi) {
    if (estNuit()) return 'Poser le téléphone hors de la chambre, puis revenir te coucher.';
    if (quoi === 'pmo') return S.plans.pmo;
    if (quoi === 'deborde') return 'Garder une seule chose pour le reste de la journée.';
    if (quoi === 'ennui') { const l = S.plans.ennui; return l[Math.floor(Math.random() * l.length)] + '.'; }
    return S.plans.mal;
  }
  function renderSOS() {
    const s = U.sos, fermer = `<button type="button" class="rond" data-s="fermer" aria-label="Fermer le SOS">${ICONE.croix}</button>`;
    let h;
    SD.classList.remove('vague');
    if (s.etape === 'quoi') {
      h = `<div class="p-haut">${fermer}<span>SOS</span></div>
        <h2 class="p-titre" id="s-titre">Qu'est-ce qui se passe&nbsp;?</h2>
        <p class="p-sous">Un toucher, et on respire ensemble.</p>
        <div class="choix-sos">${Object.entries(QUOI).map(([k, q]) => `<button type="button" data-s="quoi" data-v="${k}">${q.nom}${ICONE.chevron}</button>`).join('')}</div>
        <div class="p-bas"><button type="button" class="lien" data-s="gere">Ça passe déjà. Je gère, merci.</button></div>`;
    } else {
      SD.classList.add('vague');
      const issue = s.quoi === 'pmo'
        ? `<button type="button" class="bouton citron" data-s="tenu">J'ai tenu</button><button type="button" class="lien" data-s="craque">J'ai craqué</button>`
        : `<button type="button" class="bouton citron" data-s="tenu">${s.quoi === 'deborde' ? 'Garder une seule chose' : 'Ça va mieux'}</button><button type="button" class="lien" data-s="fermer">Fermer</button>`;
      h = `<div class="eau" aria-hidden="true"></div>
        <div class="p-haut">${fermer}<span>${QUOI[s.quoi].court}</span></div>
        <h2 class="p-titre" id="s-titre">Laisse passer<br>la vague.</h2>
        <p class="p-sous">Elle monte, puis elle redescend. Respire avec l'eau&nbsp;: elle monte, tu inspires.</p>
        <div class="souffle"><span class="souffle-mot" aria-hidden="true"><span class="inspire">Inspire</span><span class="expire">Expire</span></span>
          <span class="reste" id="s-reste" role="timer" aria-label="Temps restant">${s.fini ? 'Passée.' : minSec(VAGUE)}</span></div>
        <div class="p-bas">
          <div class="plan-sos"><p class="plan-tag">Après la vague, ton plan</p><p class="plan">${esc(s.plan)}</p></div>
          ${s.fini ? issue : '<button type="button" class="lien" data-s="fin">C\'est déjà passé</button>'}
        </div>`;
    }
    SD.innerHTML = `<div class="p-cadre">${h}</div>`;
    if (s.etape === 'vague' && !s.fini) lancerVague();
  }
  const minSec = s => `${Math.floor(s / 60)}:${deux(s % 60)}`;
  function lancerVague() {
    clearInterval(U.vague);
    if (!U.sos.debut) U.sos.debut = Date.now();
    U.vague = setInterval(() => {
      const r = Math.max(0, VAGUE - Math.floor((Date.now() - U.sos.debut) / 1000)), el = $('#s-reste');
      if (!el) { clearInterval(U.vague); return; }
      el.textContent = minSec(r);
      if (!r) finirVague();
    }, 500);
  }
  // Fin de la vague (à 90 s, ou quand Mehdi dit que c'est passé) : les boutons arrivent
  function finirVague() {
    clearInterval(U.vague);
    U.sos.fini = true;
    renderSOS();
    const b = SD.querySelector('[data-s="tenu"]'); if (b) b.focus();
  }
  function noterSOS(issue) {
    const s = U.sos;
    S.sos.push({ le: Date.now(), quoi: s.quoi, issue, nuit: estNuit() });
  }
  SD.addEventListener('click', e => {
    const b = e.target.closest('[data-s]');
    if (!b || b.disabled) return;
    const s = U.sos, a = b.dataset.s;
    if (a === 'fermer') {
      if (s.etape !== 'quoi') { noterSOS(null); sauver(); }
      SD.close(); return;
    }
    if (a === 'quoi') { s.quoi = b.dataset.v; s.plan = planSOS(s.quoi); s.etape = 'vague'; renderSOS(); const f = SD.querySelector('[data-s="fin"]'); if (f) f.focus(); return; }
    if (a === 'gere') {
      s.quoi = 'pmo'; noterSOS('tenu'); noterVictoire(); sauver(); SD.close();
      dire(`Bien vu. Une victoire de plus : ça fait ${S.pmo.victoires}.`);
      return;
    }
    if (a === 'fin') { finirVague(); return; }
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
