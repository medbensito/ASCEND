  // ---------- Balayer vers la gauche pour supprimer ----------
  // Une liste porte data-balayer="nom" ; chaque ligne (data-id) a un .b-contenu qui glisse et un bouton .b-suppr derrière.
  // Un petit balayage ouvre « Supprimer » ; un grand balayage supprime tout de suite. BALAYER[nom](id) supprime.
  const BALAYER = {};
  const OUVERT = 92;   // largeur du bouton « Supprimer »
  let B = null, ligneOuverte = null, balayeA = 0;
  const posLigne = (li, x, anime) => {
    const c = li.querySelector('.b-contenu');
    c.style.transition = anime ? '' : 'none';
    c.style.transform = x ? `translateX(${x}px)` : '';
    li.classList.toggle('b-ouvert', x < 0);
  };
  function fermerLigne() { if (ligneOuverte && ligneOuverte.isConnected) posLigne(ligneOuverte, 0, true); ligneOuverte = null; }
  function supprimerLigne(li) {
    const ul = li.closest('[data-balayer]'), fn = ul && BALAYER[ul.dataset.balayer];
    ligneOuverte = null;
    if (fn) fn(li.dataset.id);
  }
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest('.b-contenu');
    if (ligneOuverte && (!c || c.parentElement !== ligneOuverte) && !e.target.closest('.b-suppr')) fermerLigne();
    if (!c || e.target.closest('.poignee') || G || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const li = c.parentElement;
    B = { li, id: e.pointerId, x0: e.clientX, y0: e.clientY, base: li === ligneOuverte ? -OUVERT : 0, x: 0, sens: null, large: li.getBoundingClientRect().width };
  });
  document.addEventListener('pointermove', e => {
    if (!B || e.pointerId !== B.id) return;
    const dx = e.clientX - B.x0, dy = e.clientY - B.y0;
    if (!B.sens) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) { B.sens = 'x'; try { B.li.querySelector('.b-contenu').setPointerCapture(e.pointerId); } catch (_) {} }
      else if (Math.abs(dy) > 8) { B = null; return; }
      else return;
    }
    e.preventDefault();
    let x = Math.min(0, B.base + dx);
    if (x < -OUVERT) x = -OUVERT + (x + OUVERT) * .85;   // un peu de résistance au-delà du bouton
    B.x = x;
    posLigne(B.li, x, false);
  }, { passive: false });
  function finBalayage() {
    if (!B) return;
    const { li, x, sens, large } = B;
    B = null;
    if (sens !== 'x') return;
    balayeA = Date.now();   // le relâché ne doit pas cocher la ligne
    if (x < -large * .55) { posLigne(li, -large, true); setTimeout(() => supprimerLigne(li), 160); return; }
    if (x < -OUVERT / 2) { posLigne(li, -OUVERT, true); ligneOuverte = li; } else { posLigne(li, 0, true); if (ligneOuverte === li) ligneOuverte = null; }
  }
  document.addEventListener('pointerup', finBalayage);
  document.addEventListener('pointercancel', () => { if (B) { posLigne(B.li, B.base, true); B = null; } });
  document.addEventListener('click', e => {
    // Le clic qui suit un balayage (sur la ligne, ou sur celle qui prend sa place) ne compte pas
    if (balayeA && Date.now() - balayeA < 350 && !e.target.closest('.toast')) { balayeA = 0; e.preventDefault(); e.stopImmediatePropagation(); return; }
    const s = e.target.closest('.b-suppr');
    if (s) { e.preventDefault(); e.stopImmediatePropagation(); supprimerLigne(s.closest('li')); }
  }, true);
  // Au clavier (ou VoiceOver), le bouton « Supprimer » se montre quand il reçoit le focus
  document.addEventListener('focusin', e => {
    const s = e.target.closest && e.target.closest('.b-suppr');
    if (s) { const li = s.closest('li'); if (ligneOuverte !== li) fermerLigne(); posLigne(li, -OUVERT, true); ligneOuverte = li; }
    else if (ligneOuverte && !ligneOuverte.contains(e.target)) fermerLigne();
  });
  const boutonSuppr = c => `<button type="button" class="b-suppr" aria-label="Supprimer ${esc(c.nom)}"><span class="b-suppr-in">${ICONE.poubelle}<span>Supprimer</span></span></button>`;
