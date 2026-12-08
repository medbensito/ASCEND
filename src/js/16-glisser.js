  // ---------- Glisser pour changer l'ordre ----------
  // Une liste porte data-glisser="nom" ; chaque ligne déplaçable a data-id et une poignée (.poignee).
  // On tient la poignée et on glisse ; au clavier, flèches haut et bas. GLISSER[nom](ids) reçoit le nouvel ordre.
  const GLISSER = {};
  const lignesMobiles = ul => [...ul.children].filter(li => li.querySelector('.poignee'));
  function deplacerA(ul, li, cible) {
    const ids = lignesMobiles(ul).map(x => x.dataset.id).filter(x => x !== li.dataset.id);
    ids.splice(cible, 0, li.dataset.id);
    const fn = GLISSER[ul.dataset.glisser];
    if (fn) fn(ids, li.dataset.id);
  }
  const reprendrePoignee = idc => {
    const p = document.querySelector(`[data-glisser] .poignee[data-id="${idc}"]`);
    if (p) p.focus({ preventScroll: true });
  };
  let G = null;   // le glissement en cours
  document.addEventListener('pointerdown', e => {
    const p = e.target.closest('.poignee');
    if (!p || G || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const ul = p.closest('[data-glisser]'), li = p.closest('li');
    if (!ul || !li) return;
    e.preventDefault();
    const lignes = lignesMobiles(ul), depart = lignes.indexOf(li);
    const boites = lignes.map(x => x.getBoundingClientRect());
    // de combien glissent les autres : l'écart réel entre deux lignes voisines
    const saut = lignes.length < 2 ? 0 : depart < lignes.length - 1 ? boites[depart + 1].top - boites[depart].top : boites[depart].top - boites[depart - 1].top;
    G = { ul, li, lignes, depart, cible: depart, boites, saut, y0: e.clientY };
    try { p.setPointerCapture(e.pointerId); } catch (_) {}
    li.classList.add('glisse');
    ul.classList.add('en-glisse');
  });
  document.addEventListener('pointermove', e => {
    if (!G) return;
    e.preventDefault();
    const { li, lignes, depart, boites } = G;
    const dy = e.clientY - G.y0;
    li.style.transform = `translateY(${dy}px)`;
    const centre = boites[depart].top + boites[depart].height / 2 + dy;
    let cible = 0;
    lignes.forEach((x, i) => { if (i !== depart && boites[i].top + boites[i].height / 2 < centre) cible++; });
    G.cible = cible;
    lignes.forEach((x, i) => {
      if (i === depart) return;
      const d = i > depart && i <= cible ? -G.saut : i < depart && i >= cible ? G.saut : 0;
      x.style.transform = d ? `translateY(${d}px)` : '';
    });
  }, { passive: false });
  function finGlisse() {
    if (!G) return;
    const { li, ul, lignes, depart, cible } = G;
    G = null;
    lignes.forEach(x => { x.style.transform = ''; x.classList.remove('glisse'); });
    ul.classList.remove('en-glisse');
    if (cible !== depart) deplacerA(ul, li, cible);
  }
  document.addEventListener('pointerup', finGlisse);
  document.addEventListener('pointercancel', finGlisse);
  document.addEventListener('keydown', e => {
    const p = e.target.closest && e.target.closest('.poignee');
    if (!p || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    const ul = p.closest('[data-glisser]'), li = p.closest('li');
    if (!ul || !li) return;
    e.preventDefault();
    const lignes = lignesMobiles(ul), i = lignes.indexOf(li), cible = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (cible < 0 || cible >= lignes.length) return;
    deplacerA(ul, li, cible);
    reprendrePoignee(li.dataset.id);
  });
  const poignee = (c, ou) => `<button type="button" class="poignee" data-id="${c.id}" aria-label="Déplacer ${esc(c.nom)}${ou ? ` (${ou})` : ''}">${ICONE.poignee}</button>`;
