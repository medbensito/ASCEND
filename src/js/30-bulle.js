  // ===== Édition 45 : pincer pour zoomer, dessiner la durée, la bulle d'ajout (vue Jour debout) =====

  // ---------- Le zoom ----------
  const zoomMax = () => Math.max(3, ZOOM_PX / (PLAGE.Hfit || 24));
  const zoome = () => (U.zoom || 1) > 1.001;
  const heureZoom = m => { m = Math.max(0, Math.min(1440, Math.round(m / 5) * 5)); const h = Math.floor(m / 60), mn = m % 60; return mn ? `${h} h ${String(mn).padStart(2, '0')}` : `${h} h`; };
  // Le repère « ×2,4 · 8 h 30 – 14 h 30 » et la mini-carte de la journée (la part visible, en violet)
  function majZoomRepere(montrer) {
    const d = $('#ecran .cal-jour .defile');
    if (!d) return;
    const ancre = d.querySelector('.zoom-ancre'), cols = d.querySelector('.colonnes');
    if (!ancre || !cols) return;
    const z = H / (PLAGE.Hfit || H), c0 = cols.getBoundingClientRect().top - d.getBoundingClientRect().top + d.scrollTop;
    const m1 = (d.scrollTop - c0) / H * 60, m2 = (d.scrollTop + d.clientHeight - c0) / H * 60;
    ancre.style.setProperty('--vue-h', d.clientHeight + 'px');
    ancre.classList.toggle('actif', z > 1.001);
    const rep = ancre.querySelector('.zoom-repere');
    rep.textContent = `×${virgule(z)} · ${heureZoom(m1)} – ${heureZoom(m2)}`;
    const a = PLAGE.a * 60, b = PLAGE.b * 60, i = ancre.querySelector('.mini-carte i');
    i.style.top = Math.max(0, (m1 - a) / (b - a) * 100) + '%';
    i.style.height = Math.max(4, Math.min(100, (Math.min(m2, b) - Math.max(m1, a)) / (b - a) * 100)) + '%';
    if (montrer && z > 1.001) {
      rep.classList.add('voir');
      clearTimeout(majZoomRepere.t);
      majZoomRepere.t = setTimeout(() => rep.classList.remove('voir'), 1400);
    }
  }
  // Pendant le pincement : on étire la grille en place, sans la redessiner (le doigt garde la main)
  function etirer(pz, z) {
    const H1 = PLAGE.Hfit * z, r = H1 / pz.H0;
    document.documentElement.style.setProperty('--H', H1 + 'px');
    pz.els.forEach(x => {
      x.el.style.top = (x.top * r).toFixed(1) + 'px';
      if (x.bloc) x.el.style.height = Math.max(x.vrai * r, 20).toFixed(1) + 'px';
      else if (x.bande) x.el.style.height = (x.h * r).toFixed(1) + 'px';
    });
    pz.d.classList.toggle('ajuste', z <= 1.001);
    pz.d.scrollTop = pz.min / 60 * H1 + pz.c0 - pz.y;
    const H0 = H; H = H1; majZoomRepere(true); H = H0;
  }

  // ---------- La bulle ----------
  const defautBulle = () => (catsActives().find(c => c.id === 'autre') || catsActives()[0] || S.categories[0]).id;
  function ouvrirBulle(k, debut, fin) {
    U.brouillon = { k, debut, fin, bulle: true };
    U.bulleTexte = ''; U.bulleCat = null; U.selection = null;
    render('bulle');
  }
  // Ce que la bulle va poser : le nom, le type et la catégorie compris dans la phrase ; une durée écrite (« 1h15 ») allonge le tracé
  function plageBulle(b = U.brouillon) {
    const txt = (U.bulleTexte || '').trim(), r = txt ? comprendre(txt, aujourdhui()) : { titre: '', morceaux: [] };
    const type = r.type || 'tache';
    const fin = r.duree ? Math.min(b.debut + r.duree, 1440) : b.fin;
    return { r, txt, type, c: cat(U.bulleCat || r.cat || defautBulle()), debut: b.debut, fin, k: b.k };
  }
  function pucesBulle(p) {
    const quoi = p.type === 'tache'
      ? `<button type="button" class="bp bp-cat" data-bulle-cat style="--c:${p.c.couleur}" aria-label="Catégorie : ${esc(p.c.nom)}. Toucher pour changer" data-focus="bulle-cat"><i aria-hidden="true">${p.c.icone}</i>${esc(p.c.nom)}</button>`
      : `<span class="bp bp-cat" style="--c:${JOMO[p.type].couleur}"><i aria-hidden="true">${JOMO[p.type].icone}</i>${JOMO[p.type].nom}</span>`;
    const pts = p.type === 'tache' ? (p.k > aujourdhui() ? `+${p.c.points} pts` : "0 pt aujourd'hui")
      : p.type === 'libre' ? `+${CONFIG.points.libre} si rien n'empiète` : p.type === 'sansecran' ? `+${CONFIG.points.sansecran} si tenu` : 'Sans points';
    return `${quoi}<span class="bp">${hhmm(p.debut)} – ${finTexte(p.fin)}</span><span class="bp">${pts}</span>`;
  }
  function vueBulle(b) {
    const p = plageBulle(b);
    return `<section class="bulle" role="dialog" aria-label="Nouvelle étape ${quandJour(b.k)}, de ${hhmm(p.debut)} à ${finTexte(p.fin)}" style="top:${(p.fin / 60 * H + 8).toFixed(1)}px">
      <form class="bulle-form" data-bulle-form novalidate>
        <label class="bulle-champ"><input id="bulle-texte" type="text" autocomplete="off" autocapitalize="sentences" enterkeyhint="done" spellcheck="false" data-focus="bulle" value="${esc(U.bulleTexte || '')}" placeholder="Muscu, appel client, lire…" aria-label="Nom de la nouvelle étape, écris comme tu parles"><small aria-hidden="true">Écris comme tu parles</small></label>
        <div class="bulle-puces" id="bulle-puces">${pucesBulle(p)}</div>
        <p class="bulle-erreur" id="bulle-erreur" role="alert"></p>
        <div class="bulle-bas"><button type="button" class="lien fort" data-bulle-plus data-focus="bulle-plus">Plus d'options</button><button type="submit" class="bouton bulle-poser" data-focus="bulle-poser">Poser</button></div>
      </form></section>`;
  }
  // Au fil de la frappe : les puces suivent, le tracé aussi si une durée est écrite
  function majBulle(v) {
    U.bulleTexte = v;
    const b = U.brouillon;
    if (!b) return;
    const p = plageBulle(b), el = $('#bulle-puces'), err = $('#bulle-erreur');
    if (el) el.innerHTML = pucesBulle(p);
    if (err) err.textContent = '';
    const tr = $('#ecran .bloc.brouillon.trace');
    if (tr) {
      const h = Math.max((p.fin - p.debut) / 60 * H, HMIN);
      tr.style.height = h + 'px';
      tr.classList.toggle('court', h < 42);
      const s = tr.querySelector('.b-texte small');
      if (s) s.textContent = `${hhmm(p.debut)} – ${finTexte(p.fin)} · ${duree(p.fin - p.debut)}`;
    }
    placerBulle();
  }
  // Sous le tracé si elle y tient, sinon au-dessus, sinon contre le bas de ce qu'on voit (le clavier compris)
  function placerBulle() {
    const bu = $('#ecran .bulle');
    if (!bu) return;
    const d = bu.closest('.defile'), tr = d && d.querySelector('.bloc.brouillon');
    if (!tr) return;
    const rd = d.getBoundingClientRect(), rt = tr.getBoundingClientRect(), rg = bu.parentElement.getBoundingClientRect(), h = bu.offsetHeight;
    const vv = window.visualViewport, bas = Math.min(rd.bottom, vv ? vv.offsetTop + vv.height : innerHeight) - 6, haut = rd.top + 6;
    let y = rt.bottom + 8;
    if (y + h > bas) y = rt.top - 8 - h >= haut ? rt.top - 8 - h : Math.max(haut, bas - h);
    bu.style.top = (y - rg.top).toFixed(1) + 'px';
  }
  async function poserBulle() {
    const b = U.brouillon;
    if (!b) return;
    const p = plageBulle(b), titre = p.r.titre || p.txt || (p.type === 'libre' || p.type === 'sansecran' ? JOMO[p.type].nom : '');
    if (!titre) {
      const e = $('#bulle-erreur'), i = $('#bulle-texte');
      if (e) e.textContent = p.type === 'evenement' ? "Donne un nom à l'événement." : 'Donne un nom à la tâche.';
      if (i) i.focus();
      return;
    }
    if (p.type === 'tache' && !(await accepterPlafond(p.k, null, p.debut, p.fin))) return;
    const el = { id: uid(), type: p.type, titre, date: p.k, debut: p.debut, fin: p.fin, flou: false, moment: null, finLe: null, rep: null,
      cat: p.type === 'tache' ? p.c.id : S.categories[0].id, objectif: null, exceptions: {}, faits: {}, creeLe: Date.now() };
    S.elements.push(el);
    const cle = el.id + '|' + el.date, n = trouver(cle);
    const message = el.type === 'evenement' ? 'Événement ajouté.' : n && !prevue(n) ? (el.type === 'tache' ? 'Tâche ajoutée. Ajoutée le jour même : pas de points cette fois.' : 'Ajouté. Déjà commencé : pas de points cette fois.')
      : { tache: 'Tâche ajoutée.', libre: 'Temps pour moi protégé. 🌿', sansecran: 'Moment sans écran prévu. 📵' }[el.type];
    sauver();
    U.brouillon = null; U.bulleTexte = ''; U.bulleCat = null; U.selection = null;
    if (zoome()) U.repere = cle;
    U.garderDefilement = true;
    render('o' + cle);
    dire(message);
    feliciter();
  }
  function plusBulle() {
    const b = U.brouillon;
    if (!b) return;
    const p = plageBulle(b);
    ouvrirTache(null, { type: p.type, titre: p.r.titre || p.txt, date: p.k, debut: p.debut, fin: p.fin, cat: p.c.id });
  }
