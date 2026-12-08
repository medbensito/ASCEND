  // ---------- Rendu ----------
  const ONGLETS = [['accueil', 'Accueil'], ['calendrier', 'Agenda'], ['objectifs', 'Ascension'], ['progression', 'Progrès']];
  function renderOnglets() {
    // Une réponse t'attend (moment sans écran à valider, tâches pas faites) : un point sur Progression, où sont ces cartes
    // Le point de la semaine attend : un point sur Ascension
    const att = { progression: aValider().length + pasFaites().length > 0, objectifs: !!pointAttendu() };
    const pourquoi = { progression: "une réponse t'attend", objectifs: 'le point de la semaine t\'attend' };
    const onglet = ([id, nom]) => `<button type="button" class="onglet" data-onglet="${id}"${U.onglet === id ? ' aria-current="page"' : ''} data-focus="tab-${id}"${att[id] ? ` aria-label="${nom}, ${pourquoi[id]}"` : ''}>${ICONE[id]}<span>${nom}</span>${att[id] ? '<i class="point-tab" aria-hidden="true"></i>' : ''}</button>`;
    $('#onglets').innerHTML = ONGLETS.slice(0, 2).map(onglet).join('') + `<button type="button" class="onglet-plus" data-action="ajouter" data-focus="plus" aria-label="Ajouter une tâche">${ICONE.plus}</button>` + ONGLETS.slice(2).map(onglet).join('');
  }
  function signatureFocus() { const a = document.activeElement; return a && a.dataset && a.dataset.focus ? a.dataset.focus : null; }
  function render(focus) {
    const f = focus || signatureFocus();
    const E = $('#ecran');
    appliquerLook();
    document.documentElement.dataset.lum = lumiereDe(minNow());     // Prisme : le ciel en haut de chaque écran suit l'heure
    const ancien = $('#ecran .defile');
    if (ancien && !ancien.classList.contains('ajuste')) U.defile[ancien.dataset.defile] = ancien.scrollTop;
    if (U.recentrer) { U.defile = {}; U.recentrer = false; }
    // Téléphone couché : le calendrier seul, quel que soit l'onglet ; redressé, on retrouve l'onglet
    const couche = paysage();
    document.documentElement.classList.toggle('paysage', couche);
    const plein = couche || (U.onglet === 'calendrier' && S.vueCal === 'jour');
    E.classList.toggle('plein', plein);
    const haut = E.scrollTop;
    const jourDebout = !couche && U.onglet === 'calendrier' && S.vueCal === 'jour';   // éditions 44-45 : la journée entière, étirée au pincement
    if (!jourDebout) U.zoom = 1;
    reglerHeure((couche && S.vueCal !== 'mois') || jourDebout, jourDebout ? Math.min(U.zoom || 1, zoomMax()) : 1);
    E.innerHTML = couche ? vuePaysage() : { accueil: vueAccueil, calendrier: vueCalendrier, objectifs: vueObjectifs, progression: vueProgression }[U.onglet]();
    if (U.garderDefilement) E.scrollTop = haut;
    U.garderDefilement = false;
    renderOnglets();
    U.reaction = false;
    const d = $('#ecran .defile');
    if (d && PLAGE.ajuste) {
      // La place réelle est connue une fois la vue posée : on s'y ajuste (une seule reprise)
      if (Math.abs(d.clientHeight - PLAGE.dispo) > 1) { PLAGE.dispo = d.clientHeight; return render(focus); }
      d.scrollTop = PLAGE.a * H - 8;
    } else if (d && U.ancre) {
      // Après un pincement : la même heure reste sous les doigts
      const c = d.querySelector('.colonnes'), c0 = c ? c.getBoundingClientRect().top - d.getBoundingClientRect().top + d.scrollTop : 0;
      d.scrollTop = U.ancre.min / 60 * H + c0 - U.ancre.y;
      U.ancre = null;
    } else if (d) {
      if (U.defile.jour != null) d.scrollTop = U.defile.jour;
      else d.scrollTop = Math.max(0, (U.date === aujourdhui() ? Math.min(Math.floor(minNow() / 60) * 60 - 60, 16 * 60) : CONFIG.ouverture * 60) / 60 * H);
    }
    if (U.repere) { const r = $('#ecran .repere'); if (r && !PLAGE.ajuste) r.scrollIntoView({ block: 'center' }); U.repere = null; }
    if (jourDebout) { majZoomRepere(); placerBulle(); }
    teinterHaut();
    document.documentElement.classList.toggle('defile-haut', E.scrollTop > 40);
    if (f) { const c = document.querySelector(`#ecran [data-focus="${CSS.escape(f)}"], #onglets [data-focus="${CSS.escape(f)}"]`); if (c) c.focus({ preventScroll: true }); }
  }
  function changerOnglet(id) {
    if (U.onglet === id) { $('#ecran').scrollTo({ top: 0, behavior: 'smooth' }); return; }
    U.onglet = id; S.onglet = id; U.selection = null; U.brouillon = null;
    ecrire();
    $('#ecran').scrollTop = 0;
    render('tab-' + id);
  }
  function naviguer(sens) {
    U.selection = null; U.brouillon = null;
    if (S.vueCal === 'jour') U.date = decaler(U.date, sens); else if (S.vueCal === 'mois') U.date = moisPlus(U.date, sens); else U.date = decaler(U.date, 7 * sens);
    U.garderDefilement = true;
    render();
  }
  function allerA(k, vue) {
    U.date = k; U.selection = null; U.brouillon = null;
    if (vue) { S.vueCal = vue; ecrire(); }
    U.garderDefilement = vue !== 'jour';
    render();
  }

  // ---------- Cocher ----------
  function cocher(cle) {
    const o = trouver(cle);
    if (!o || o.el.type !== 'tache') return;
    const e = enCours();
    const msg = e && e.o.cle === cle ? terminer() : basculerTache(o);          // cocher la tâche commencée, c'est la terminer
    sauver();
    U.garderDefilement = true;
    render();
    dire(msg);
    feliciter();
  }

  // ---------- Gestes sur la grille (vue Jour) ----------
  // Souris : glisser sur un vide dessine une plage ; glisser une plage la déplace ; son bord bas la redimensionne.
  // Tactile : appui long puis glisser dessine ; appui long sur une plage la soulève ; les poignées la redimensionnent.
  // Un toucher simple sur un vide pose une « Nouvelle » plage d'une heure, à ajuster puis à toucher pour la remplir.
  let G = null;
  const actifG = () => G && ['creer', 'deplacer', 'redim'].includes(G.mode);
  function sous(e) {
    const r = G.cols.getBoundingClientRect(), n = G.cols.children.length;
    const i = borne(Math.floor((e.clientX - r.left) / (r.width / n)), 0, n - 1);
    return { min: (e.clientY - r.top) / H * 60, k: G.cols.children[i].dataset.jour, col: G.cols.children[i] };
  }
  function cible(blocEl) {
    if (blocEl.dataset.brouillon) return Object.assign({ brouillon: true }, U.brouillon);
    const o = trouver(blocEl.dataset.cle);
    return o ? { o, k: o.k, debut: o.el.debut, fin: o.el.fin } : null;
  }
  function demarrerG(mode) {
    G.mode = mode;
    clearTimeout(G.minuteur);
    try { G.cols.setPointerCapture(G.id); } catch (e) { /* déjà capturé */ }
    if (navigator.vibrate && G.tactile) { try { navigator.vibrate(8); } catch (e) { /* facultatif */ } }
    if (mode === 'creer') {
      const p = sous(G.depart);
      G.k = p.k;
      G.m0 = borne(Math.floor(p.min / CONFIG.pas) * CONFIG.pas, 0, 1440 - CONFIG.pas);
      G.vue = document.createElement('div');
      G.trace = !paysage() && S.vueCal === 'jour';
      G.vue.className = 'bloc brouillon leve' + (G.trace ? ' trace' : '');
      G.vue.style.cssText = 'left:2px;width:calc(100% - 4px)';
      G.vue.innerHTML = G.trace ? '<span class="b-texte"><i class="prisme-point"></i><small></small></span>' : '<span class="b-texte"><b>Nouvelle</b><small></small></span>';
      p.col.appendChild(G.vue);
      if (G.trace) {
        G.etiq = document.createElement('span');
        G.etiq.className = 'trace-etiquette';
        G.etiq.setAttribute('aria-hidden', 'true');
        G.cols.parentElement.appendChild(G.etiq);
      }
      G.min0 = p.min; G.debut = G.m0; G.fin = Math.min(G.m0 + CONFIG.duree, 1440);
      majVueG();
      return;
    }
    G.t = cible(G.blocEl);
    if (!G.t) { G.mode = 'libre'; return; }
    G.debut = G.t.debut; G.fin = G.t.fin; G.k = G.t.k;
    G.min0 = sous(G.depart).min;
    G.vue = G.blocEl;
    G.vue.classList.add('leve');
    if (mode === 'deplacer') { G.vue.style.left = '2px'; G.vue.style.width = 'calc(100% - 4px)'; }
  }
  function majVueG() {
    const v = G.vue, h = Math.max((G.fin - G.debut) / 60 * H, 22);
    v.style.top = G.debut / 60 * H + 'px';
    v.style.height = h + 'px';
    v.classList.toggle('court', h < 42);
    const s = v.querySelector('.b-texte small');
    if (s) s.textContent = `${hhmm(G.debut)} – ${finTexte(G.fin)}${G.trace ? ' · ' + duree(G.fin - G.debut) : ''}`;
    if (G.etiq) {
      // L'étiquette suit le bord qui bouge, au-dessus du doigt
      // Le doigt tient le bord qui bouge : l'étiquette se pose de l'autre côté du tracé, bien en vue
      const bord = G.debut < G.m0 ? G.debut : G.fin;
      G.etiq.textContent = `${hhmm(G.debut)} → ${finTexte(G.fin)} · ${duree(G.fin - G.debut)}`;
      G.etiq.style.top = (bord === G.fin ? Math.max(0, G.debut / 60 * H - 36) : G.fin / 60 * H + 8) + 'px';
      if (G.dernierBord !== bord && G.bouge && navigator.vibrate) { try { navigator.vibrate(3); } catch (e) { /* facultatif */ } }
      G.dernierBord = bord;
    }
  }
  function suivre(e, sansBord) {
    const p = sous(e);
    if (G.mode === 'creer') {
      if (!G.bouge && Math.abs(p.min - G.min0) < CONFIG.pas) { G.debut = G.m0; G.fin = Math.min(G.m0 + CONFIG.duree, 1440); }
      else {
        G.bouge = true;
        const m = borne(caler(p.min), 0, 1440);
        if (m >= G.m0 + CONFIG.pas) { G.debut = G.m0; G.fin = m; }
        else if (m <= G.m0) { G.debut = m; G.fin = G.m0 + CONFIG.pas; }
        else { G.debut = G.m0; G.fin = G.m0 + CONFIG.pas; }
      }
    } else if (G.mode === 'deplacer') {
      const d = G.t.fin - G.t.debut;
      G.debut = borne(caler(G.t.debut + p.min - G.min0), 0, 1440 - d);
      G.fin = G.debut + d;
      if (p.k !== G.k) { G.k = p.k; p.col.appendChild(G.vue); }       // plusieurs colonnes (semaine couchée) : d'un jour à l'autre
    } else if (G.mode === 'redim') {
      const m = borne(caler(p.min), 0, 1440);
      if (G.bord === 'haut') G.debut = Math.min(m, G.t.fin - CONFIG.pas);
      else G.fin = Math.max(m, G.t.debut + CONFIG.pas);
    }
    majVueG();
    if (!sansBord) defilerBord(e);
  }
  let rafBord = null;
  function defilerBord(e) {
    const d = G.cols.closest('.defile'), r = d.getBoundingClientRect();
    const v = e.clientY < r.top + 40 ? -8 : e.clientY > r.bottom - 40 ? 8 : 0;
    G.dernier = e;
    if (!v) { cancelAnimationFrame(rafBord); rafBord = null; return; }
    if (rafBord) return;
    const pas = () => {
      if (!actifG()) { rafBord = null; return; }
      const r2 = d.getBoundingClientRect();
      const v2 = G.dernier.clientY < r2.top + 40 ? -8 : G.dernier.clientY > r2.bottom - 40 ? 8 : 0;
      if (!v2) { rafBord = null; return; }
      d.scrollTop += v2;
      suivre(G.dernier, true);
      rafBord = requestAnimationFrame(pas);
    };
    rafBord = requestAnimationFrame(pas);
  }
  async function terminerG() {
    const g = G;
    G = null;
    cancelAnimationFrame(rafBord); rafBord = null;
    U.avaler = Date.now();
    if (g.mode === 'creer') {
      g.vue.remove();
      if (g.etiq) g.etiq.remove();
      if (g.trace) return ouvrirBulle(g.k, g.debut, g.fin);
      U.brouillon = { k: g.k, debut: g.debut, fin: g.fin };
      U.selection = null;
      ouvrirTache(null, { date: g.k, debut: g.debut, fin: g.fin });
      render();
      return;
    }
    const t = g.t;
    const change = g.debut !== t.debut || g.fin !== t.fin || g.k !== t.k;
    if (t.brouillon) { U.brouillon = Object.assign({}, U.brouillon, { k: g.k, debut: g.debut, fin: g.fin }); render(U.brouillon.bulle ? 'bulle' : null); return; }
    if (!change) { if (g.tactile) U.selection = t.o.cle; render(); return; }
    if (t.o.el.type === 'tache' && !(await accepterPlafond(g.k, t.o.cle, g.debut, g.fin))) { render(); return; }
    let portee = 'une';
    if (t.o.el.rep) { portee = await demanderPortee('Déplacer'); if (!portee) { render(); return; } }
    const cle = appliquer(t.o, { date: g.k, debut: g.debut, fin: g.fin }, portee);
    sauver();
    U.selection = g.tactile ? cle : null;
    render();
    if (!avertirLibre(cle)) dire(`${t.o.el.titre} : ${g.k !== t.k ? quandJour(g.k) + ', ' : ''}${hhmm(g.debut)} – ${finTexte(g.fin)}`);
  }
  const ECRAN = $('#ecran');
  ECRAN.addEventListener('pointerdown', e => {
    if (G || PZ || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('.rond-coche, .trou, .bulle')) return;
    const tactile = e.pointerType !== 'mouse';
    const cols = e.target.closest('.colonnes');
    if (!cols) {
      // Ailleurs : seul le balayage horizontal compte (grille du mois, vue Jour)
      const zone = e.target.closest('[data-balayage], .cal-jour, .pay');
      if (zone) G = { id: e.pointerId, depart: e, x0: e.clientX, y0: e.clientY, mode: 'attente', libreSeul: true, tactile };
      return;
    }
    const poignee = e.target.closest('[data-bord]'), blocEl = e.target.closest('.bloc');
    G = { id: e.pointerId, cols, depart: e, x0: e.clientX, y0: e.clientY, tactile, blocEl, mode: 'attente' };
    G.direct = !!(blocEl && (blocEl.classList.contains('choisi') || blocEl.dataset.brouillon));
    if (poignee && blocEl && (poignee.classList.contains('poignee') || !tactile)) { G.bord = poignee.dataset.bord; demarrerG('redim'); e.preventDefault(); return; }
    if (tactile && !G.direct) G.minuteur = setTimeout(() => { if (G && G.mode === 'attente') demarrerG(blocEl ? 'deplacer' : 'creer'); }, blocEl ? CONFIG.appuiLong : CONFIG.appuiDessin);
  });
  window.addEventListener('pointermove', e => {
    if (!G || e.pointerId !== G.id) return;
    const dist = Math.hypot(e.clientX - G.x0, e.clientY - G.y0);
    if (G.mode === 'attente') {
      if (G.direct && dist > 5) demarrerG('deplacer');
      else if (G.libreSeul || G.tactile) { if (dist > 10) { clearTimeout(G.minuteur); G.mode = 'libre'; } return; }
      else if (dist > 5) demarrerG(G.blocEl ? 'deplacer' : 'creer');
      else return;
    }
    if (actifG()) { e.preventDefault(); suivre(e); }
  });
  window.addEventListener('pointerup', e => {
    if (!G || e.pointerId !== G.id) return;
    clearTimeout(G.minuteur);
    if (actifG()) { terminerG(); return; }
    const dx = e.clientX - G.x0, dy = e.clientY - G.y0, g = G;
    G = null;
    if (g.tactile && g.mode === 'libre' && Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && (U.onglet === 'calendrier' || paysage())) { U.avaler = Date.now(); naviguer(dx < 0 ? 1 : -1); }
  });
  window.addEventListener('pointercancel', e => {
    if (!G || e.pointerId !== G.id) return;
    clearTimeout(G.minuteur);
    const etait = actifG();
    if (G.mode === 'creer' && G.vue) { G.vue.remove(); if (G.etiq) G.etiq.remove(); }
    G = null;
    if (etait) render();
  });
  // ---------- Pincer pour zoomer (vue Jour debout, édition 45) ----------
  // Deux doigts sur la journée : elle s'étire (de toute la journée jusqu'à ×3 et plus), l'heure sous les doigts reste en place.
  let PZ = null;
  const ecart2 = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  function debutPince(d, yClient, z0) {
    const r = d.getBoundingClientRect(), cols = d.querySelector('.colonnes'), y = yClient - r.top;
    const c0 = cols.getBoundingClientRect().top - r.top + d.scrollTop;
    const els = [...d.querySelectorAll('.grille [style*="top:"]')].map(el => ({ el, top: parseFloat(el.style.top) || 0, h: parseFloat(el.style.height) || 0,
      vrai: el.classList.contains('bloc') ? (parseFloat(el.style.getPropertyValue('--vrai')) || (parseFloat(el.style.height) || 0)) : 0,
      bloc: el.classList.contains('bloc'), bande: el.classList.contains('bande-moment') }));
    return { d, z0, z: z0, H0: H, y, c0, min: (d.scrollTop + y - c0) / H * 60, els };
  }
  function finPince() {
    const p = PZ;
    PZ = null;
    if (!p) return;
    cancelAnimationFrame(p.raf);
    U.zoom = p.z < 1.08 ? 1 : Math.min(p.z, zoomMax());
    U.ancre = U.zoom > 1 ? { min: p.min, y: p.y } : null;
    U.defile = {};
    U.avaler = Date.now();
    U.garderDefilement = true;
    render();
    majZoomRepere(true);
  }
  const jourDeboutOuvert = () => !paysage() && U.onglet === 'calendrier' && S.vueCal === 'jour';
  ECRAN.addEventListener('touchstart', e => {
    if (e.touches.length !== 2 || !jourDeboutOuvert()) return;
    const d = e.target.closest('.cal-jour .defile');
    if (!d) return;
    if (G) { clearTimeout(G.minuteur); if (G.mode === 'creer' && G.vue) { G.vue.remove(); if (G.etiq) G.etiq.remove(); } G = null; }
    PZ = debutPince(d, (e.touches[0].clientY + e.touches[1].clientY) / 2, Math.min(U.zoom || 1, zoomMax()));
    PZ.e0 = ecart2(e.touches);
  }, { passive: true });
  ECRAN.addEventListener('touchmove', e => {
    if (!PZ || e.touches.length < 2) return;
    e.preventDefault();
    PZ.z = borne(PZ.z0 * ecart2(e.touches) / PZ.e0, 1, zoomMax());
    if (!PZ.raf) PZ.raf = requestAnimationFrame(() => { if (!PZ) return; PZ.raf = 0; etirer(PZ, PZ.z); });
  }, { passive: false });
  ECRAN.addEventListener('touchend', e => { if (PZ && e.touches.length < 2) finPince(); });
  ECRAN.addEventListener('touchcancel', () => { if (PZ) finPince(); });
  // Ordinateur : pincer sur le pavé tactile (Ctrl + molette)
  ECRAN.addEventListener('wheel', e => {
    if (!e.ctrlKey || !jourDeboutOuvert()) return;
    const d = e.target.closest('.cal-jour .defile');
    if (!d) return;
    e.preventDefault();
    const z0 = Math.min(U.zoom || 1, zoomMax()), z = borne(z0 * Math.exp(-e.deltaY / 120), 1, zoomMax());
    if (Math.abs(z - z0) < .001) return;
    PZ = debutPince(d, e.clientY, z0);
    PZ.z = z;
    finPince();
  }, { passive: false });
  // Le repère du zoom et la mini-carte suivent le défilement
  ECRAN.addEventListener('scroll', e => { if (e.target.matches && e.target.matches('.cal-jour .defile') && zoome()) majZoomRepere(true); }, true);
  // La bulle : la frappe, « Poser »
  ECRAN.addEventListener('input', e => { if (e.target.id === 'bulle-texte') majBulle(e.target.value); });
  ECRAN.addEventListener('submit', e => { if (e.target.matches('[data-bulle-form]')) { e.preventDefault(); poserBulle(); } });

  document.addEventListener('pointerdown', () => { U.avaler = 0; }, true);
  document.addEventListener('keydown', () => { U.avaler = 0; }, true);
  document.addEventListener('touchmove', e => { if (actifG()) e.preventDefault(); }, { passive: false });
  ECRAN.addEventListener('contextmenu', e => { if (e.target.closest('.colonnes')) e.preventDefault(); });

  // ---------- Clics ----------
  document.addEventListener('click', e => {
    if (e.target.closest('dialog')) return;
    if (U.avaler && Date.now() - U.avaler < 800) { U.avaler = 0; e.preventDefault(); return; }
    const b = e.target.closest('button, .colonne');
    if (!b) return;
    const d = b.dataset;
    if (d.onglet) return changerOnglet(d.onglet);
    if (d.bulleCat != null) return ouvrirChoixCat(plageBulle().c.id, id => { U.bulleCat = id; majBulle(U.bulleTexte || ''); const c = $('[data-bulle-cat]'); if (c) c.focus(); });
    if (d.bullePlus != null) return plusBulle();
    if (d.cocher) return cocher(d.cocher);
    if (d.habitude) { U.garderDefilement = true; return cocherHabitude(d.habitude); }
    if (d.priorite) return cocherPriorite(d.priorite);
    if (d.energie) return noterEnergie(+d.energie);
    if (d.coach) return actionCoach(d.coach);
    if (d.identite) return ouvrirIdentites(d.identite);
    if (d.tenu || d.pasTenu) {
      const o = trouver(d.tenu || d.pasTenu);
      if (!o) return;
      const msg = validerSansEcran(o, !!d.tenu);
      sauver(); render(); dire(msg); feliciter();
      return;
    }
    if (d.ouvrir) { const o = trouver(d.ouvrir); if (!o) return; U.brouillon = null; if (U.selection && U.selection !== o.cle) U.selection = null; return ouvrirTache(o); }
    if (d.ouvrirHab) { const h = S.habitudes.find(x => x.id === d.ouvrirHab); return h && ouvrirHabitude(h); }
    if (d.ouvrirObj) { const ob = S.objectifs.find(x => x.id === d.ouvrirObj); return ob && ouvrirObjectif(ob); }
    if (d.vueCal) { S.vueCal = d.vueCal; U.selection = null; U.brouillon = null; ecrire(); return render('vc-' + d.vueCal); }
    if (d.vueObj) { S.vueObj = d.vueObj; ecrire(); return render({ long: 'vo-l', habitudes: 'vo-h' }[d.vueObj] || 'vo-a'); }
    if (d.periode) { S.periode = +d.periode; ecrire(); U.garderDefilement = true; return render('per' + d.periode); }
    if (d.nav) return naviguer(+d.nav);
    if (d.saut) { U.date = decaler(U.date, +d.saut); U.selection = null; U.brouillon = null; return render(); }
    if (d.aller) return allerA(d.aller);
    if (d.choisir) { U.date = d.choisir; U.garderDefilement = true; return render(); }
    if (d.ouvrirJour) return allerA(d.ouvrirJour, 'jour');
    if (d.planifier) {
      const [k, debut, fin] = d.planifier.split('|').map((x, i) => i ? +x : x), f = Math.min(debut + CONFIG.duree, fin || 1440, 1440);
      if (!paysage() && S.vueCal === 'jour' && U.onglet === 'calendrier') return ouvrirBulle(k, debut, f);    // vue Jour : la bulle, sur place
      return ouvrirTache(null, { date: k, debut, fin: Math.min(debut + CONFIG.duree, 1440) });
    }
    if (clicSemaine(d)) return;
    if (clicAscension(d)) return;
    if (d.caser) return ouvrirCaser(d.caser);
    const a = d.action;
    if (a === 'remplir' && U.brouillon && U.brouillon.bulle) { const i = $('#bulle-texte'); if (i) i.focus(); return; }
    if (a === 'remplir' && U.brouillon) return ouvrirTache(null, { date: U.brouillon.k, debut: U.brouillon.debut, fin: U.brouillon.fin });
    if (a === 'recaser') return ouvrirRecaser();
    if (a === 'zoom-jour') { U.zoom = zoome() ? 1 : Math.min(zoomMax(), 88 / (PLAGE.Hfit || 24)); U.defile = {}; U.ancre = null; render('zoom-jour'); return majZoomRepere(true); }
    if (a === 'planifier') return ouvrirPlanifier();
    if (a === 'derape-plus-tard') return derapePlusTard();
    if (a === 'ajouter') {
      const auj = aujourdhui(), k = U.onglet === 'calendrier' ? U.date : auj;
      return ouvrirTache(null, { date: k < auj ? auj : k });
    }
    if (a === 'commencer' || a === 'terminer') {
      const msg = a === 'terminer' ? terminer() : (commencer(d.cle) ? `C'est parti. Touche « Terminé » quand tu as fini.` : null);
      if (!msg) return;
      sauver(); U.garderDefilement = true; render(a === 'terminer' ? null : 'mnt-go');
      dire(msg);
      if (a === 'terminer') feliciter();
      return;
    }
    if (a === 'aujourdhui') { U.recentrer = true; return allerA(aujourdhui()); }
    if (a === 'voir-tout') { U.onglet = 'calendrier'; S.onglet = 'calendrier'; S.vueCal = 'jour'; U.date = aujourdhui(); ecrire(); return render(); }
    if (a === 'profil') return ouvrirProfil();
    if (a === 'chercher') return ouvrirLoupe();
    if (a === 'serie') { U.onglet = 'objectifs'; S.onglet = 'objectifs'; S.vueObj = 'habitudes'; ecrire(); $('#ecran').scrollTop = 0; return render('tab-objectifs'); }
    if (a === 'minuteur') return ouvrirMinuteur();
    if (a === 'bilan') return ouvrirBilan();
    if (a === 'bilan-semaine') return ouvrirBilan(lundiDe(aujourdhui()));
    if (a === 'priorites') return ouvrirPriorites();
    if (a === 'pas-faites') return ouvrirPasFaites();
    if (a === 'identites') return ouvrirIdentites();
    if (a === 'recompenses') return ouvrirRecompenses();
    if (a === 'niveaux') return ouvrirNiveaux();
    if (a === 'difficile') return jourDifficile();
    if (a === 'fin-difficile') { delete S.difficiles[aujourdhui()]; sauver(); U.garderDefilement = true; render('dur'); return dire('Mode jour difficile retiré.'); }
    if (a === 'alleger') return allegerJournee();
    if (a === 'nouvelle-habitude') return ouvrirHabitude(null);
    if (a === 'nouvel-objectif') return ouvrirObjectif(null);
    if (b.classList.contains('colonne')) {
      if (U.selection || U.brouillon) { U.selection = null; U.brouillon = null; return render(); }
      const r = b.getBoundingClientRect();
      const m = borne(Math.floor((e.clientY - r.top) / H * 60 / 30) * 30, 0, 1440 - CONFIG.duree);
      if (!paysage() && S.vueCal === 'jour') return ouvrirBulle(b.dataset.jour, m, m + CONFIG.duree);
      U.brouillon = { k: b.dataset.jour, debut: m, fin: m + CONFIG.duree };
      return render();
    }
  });
  // Clavier : « / » ou Ctrl+K pour chercher ; flèches pour changer de mois ou de jour dans le calendrier
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && (U.selection || U.brouillon)) { U.selection = null; U.brouillon = null; render(); return; }
    const t = e.target;
    if (t.closest && t.closest('input, select, textarea')) return;
    if ((e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K'))) { e.preventDefault(); ouvrirLoupe(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && (U.onglet === 'calendrier' || paysage()) && !e.altKey && !e.metaKey && !e.ctrlKey && !(t.closest && t.closest('.segments, .onglets'))) {
      e.preventDefault();
      naviguer(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  // ---------- Le temps passe ----------
  function rafraichir() {
    crediter();
    const libre = !G && !PZ && !document.querySelector('dialog[open]') && !(U.brouillon && U.brouillon.bulle);
    if (libre) { U.garderDefilement = true; render(); accueillir(); }
  }
  setInterval(rafraichir, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (S.coffre.actif) envoyerCoffre(); return; }
    if (S.minuteur) { avancerMinuteur(); ecrire(); }
    rafraichir();
    synchroniser();
    planifierCoffre();
  });

  // ---------- Une app, pas une page ----------
  // Safari : pas de zoom au pincement (le réglage du viewport ne suffit pas toujours sur iPhone)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  // Tourner le téléphone : plein écran calendrier, ou retour à l'onglet
  MQ_PAYSAGE.addEventListener('change', () => {
    U.selection = null; U.brouillon = null;
    delete U.defile.jour;
    render();
  });
  window.addEventListener('resize', () => { if (paysage() && S.vueCal === 'mois' && !G) render(); });

  // ---------- Le clavier de l'iPhone ----------
  // Safari place les éléments fixes sur toute la hauteur de l'écran, même quand le clavier en cache la moitié,
  // et garde parfois un décalage après l'avoir rangé. On suit la partie réellement visible :
  // les feuilles s'y calent (au-dessus du clavier), l'app aussi dès qu'aucun champ n'est en cours de saisie.
  const VV = window.visualViewport;
  const RACINE = document.documentElement;
  // ---------- Le cadre de l'iPhone (édition 46) ----------
  // Les vrais bords (encoche, barre d'accueil), mesurés par une sonde
  function bordsReels() {
    const sonde = document.createElement('div');
    sonde.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
    document.body.appendChild(sonde);
    const cs = getComputedStyle(sonde), r = { haut: Math.round(parseFloat(cs.paddingTop)) || 0, bas: Math.round(parseFloat(cs.paddingBottom)) || 0 };
    sonde.remove();
    return r;
  }
  const enApp = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // iOS 27 dessine l'app de l'écran d'accueil sous la barre d'état mais arrête la page une barre d'état trop tôt en bas
  // (WebKit 313800) : la bande perdue cache déjà la barre d'accueil, la barre d'onglets descend d'autant.
  function cadrer() {
    const st = RACINE.style, app = enApp();
    RACINE.classList.toggle('app-ecran', app);
    st.removeProperty('--bas-sur');
    const b = bordsReels(), debout = innerHeight > innerWidth, manque = Math.round(screen.height - innerHeight);
    const court = app && debout && b.haut > 0 && manque > 10 && manque < 120;
    RACINE.classList.toggle('ecran-court', court);
    if (court) st.setProperty('--bas-sur', Math.max(0, b.bas - manque) + 'px');
    cadrer.etat = { ...b, manque: court ? manque : 0 };
  }
  // La couleur du haut de l'écran : la bande de la barre d'état et la couleur du thème la prennent
  function teinterHaut() {
    const L = LUMIERES[lumiereDe(minNow())];
    const peint = !paysage() && (U.onglet === 'accueil' || (U.onglet === 'calendrier' && S.vueCal !== 'jour'));
    let hc = peint ? L.ciel[0] : null;
    // L'accueil : le ciel du panorama est un dégradé ; la bande prend la couleur qu'il a juste sous elle
    const svg = !paysage() && U.onglet === 'accueil' && $('#ecran .pano-svg');
    if (svg) {
      const be = document.getElementById('barre-etat'), r = svg.getBoundingClientRect(), b = be ? be.getBoundingClientRect().height : bordsReels().haut, t = r.height ? Math.max(0, Math.min(1, (b - r.top) / r.height)) : 0;
      hc = t < .55 ? melange(L.ciel[0], L.ciel[1], t / .55) : melange(L.ciel[1], L.ciel[2], (t - .55) / .45);
    }
    if (hc) document.documentElement.style.setProperty('--haut-couleur', hc); else document.documentElement.style.removeProperty('--haut-couleur');
    const c = hc || getComputedStyle(document.documentElement).getPropertyValue('--ciel-a').trim() || '#f6f5f9';
    // Si l'iPhone peint lui-même la barre d'état « de la couleur de la page », c'est celle du haut de l'écran
    // (sauf quand la page est raccourcie : la bande du bas, peinte dans cette couleur, doit rester celle de la barre d'onglets)
    if (document.documentElement.classList.contains('ecran-court')) document.documentElement.style.removeProperty('--fond-page');
    else document.documentElement.style.setProperty('--fond-page', c);
    const m = document.querySelector('meta[name="theme-color"]');
    if (m && m.content !== c) m.content = c;
  }
  // Entre deux couleurs (#rrggbb), à la proportion t
  function melange(a, b, t) {
    const x = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = x(a), B = x(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  // Le contenu passe sous la barre d'état : un léger fondu, comme dans les apps d'iOS
  ECRAN.addEventListener('scroll', e => { if (e.target === ECRAN) RACINE.classList.toggle('defile-haut', ECRAN.scrollTop > 40); }, { passive: true });
  cadrer();
  window.addEventListener('resize', cadrer);
  window.addEventListener('orientationchange', () => setTimeout(cadrer, 300));
  const SAISIE = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]):not([type="color"]):not([type="file"]), textarea, select, [contenteditable="true"]';
  const enSaisie = () => { const a = document.activeElement; return !!a && a !== document.body && a.matches(SAISIE); };
  function suivreVue() {
    if (!VV || Math.abs(VV.scale - 1) > .01) return;          // zoom d'accessibilité : on ne touche à rien
    const haut = Math.max(0, Math.round(VV.offsetTop));
    const h = Math.round(VV.height);
    const bas = Math.max(0, Math.round(window.innerHeight - haut - h));
    const st = RACINE.style;
    st.setProperty('--vv-haut', haut + 'px');
    st.setProperty('--vv-bas', bas + 'px');
    st.setProperty('--vv-h', h + 'px');
    RACINE.classList.toggle('clavier', bas > 120);
    cadrer();
    if (!enSaisie()) { st.setProperty('--app-haut', haut + 'px'); st.setProperty('--app-bas', bas + 'px'); }
  }
  if (VV) {
    VV.addEventListener('scroll', suivreVue);
    VV.addEventListener('resize', () => {
      suivreVue();
      // Le clavier sort : le champ en cours reste en vue dans sa feuille
      const a = document.activeElement;
      if (enSaisie() && a.closest('dialog')) requestAnimationFrame(() => a.scrollIntoView({ block: 'nearest' }));
      requestAnimationFrame(placerBulle);
    });
    suivreVue();
  }
  // Le clavier rangé : l'écran revient à sa place
  document.addEventListener('focusout', () => setTimeout(() => {
    if (enSaisie()) return;
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    if (document.body.scrollTop) document.body.scrollTop = 0;
    suivreVue();
  }, 120));

  // ---------- Démarrage ----------
  // Mises à jour : à chaque retour dans l'app, on regarde s'il existe une nouvelle édition ; quand elle prend la main,
  // l'app se recharge d'elle-même (pendant une saisie, elle attend que la feuille se ferme).
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const avaitMain = !!navigator.serviceWorker.controller;
    let recharge = false;
    const recharger = () => {
      if (recharge) return;
      if (document.querySelector('dialog[open]')) { document.addEventListener('close', recharger, { capture: true, once: true }); return; }
      recharge = true;
      location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (avaitMain) recharger(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => { /* hors ligne indisponible */ });
  }
  try {
    const vue = +localStorage.getItem('ascend-edition') || 0;
    if (vue && vue < EDITION) setTimeout(() => dire(`ASCEND est à jour (édition ${EDITION}).`), 1900);
    if (vue !== EDITION) localStorage.setItem('ascend-edition', String(EDITION));
  } catch (e) { /* stockage indisponible */ }
  crediter();
  if (S.minuteur) { avancerMinuteur(); demarrerTic(); }
  // Écran de lancement : de la nuit à l'aube (environ 2 s), puis l'accueil arrive en douceur
  const L0 = $('#lancement'), calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  L0.innerHTML = lancementHTML();
  if (calme) L0.classList.add('calme');
  if (V.conf.actif) verrouiller(true);
  render();
  const pt = L0.querySelector('.l-nuit .l-point');
  if (pt) { const r = pt.getBoundingClientRect(); L0.style.setProperty('--cx', (r.left + r.width / 2) + 'px'); L0.style.setProperty('--cy', (r.top + r.height / 2) + 'px'); }
  // La barre du haut suit le lancement : encre pendant la nuit, ivoire dès que le jour s'ouvre
  const teinte = $('meta[name="theme-color"]'), poser = c => { if (teinte) teinte.setAttribute('content', c); };
  if (!calme) { poser('#16151c'); setTimeout(teinterHaut, 1350); }   // puis la couleur du haut de l'écran (édition 46)
  L0.classList.add('joue');
  const T = calme ? 400 : 2000;
  setTimeout(() => { L0.classList.add('parti'); document.documentElement.classList.add('entree'); }, T);
  setTimeout(() => { L0.remove(); document.documentElement.classList.remove('entree'); }, T + 1100);
  setTimeout(accueillir, T + 300);
  if (erreurStockage) dire('Attention : le téléphone refuse d\'enregistrer. Libère de la place.');
  synchroniser();
  if (S.coffre.actif) setTimeout(() => envoyerCoffre(), 5000);
  window.ascend = { version: VERSION, edition: EDITION };
})();
