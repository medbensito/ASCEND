  // ---------- Planifier ma semaine (édition 43) ----------
  // Le dimanche (ou quand on veut) : ASCEND part des objectifs (séances du trimestre, objectif de chaque catégorie),
  // de la priorité de la semaine et du bac « À caser », propose où les placer dans les créneaux libres, et Mehdi valide.
  // Règles : plafond respecté, jamais sur un rendez-vous, le moment habituel de chaque catégorie, le sport jamais deux jours
  // de suite, les grosses journées laissées tranquilles. L'app dit ce qu'elle a évité.
  const FENETRES = { matin: [8 * 60, 12 * 60], aprem: [13 * 60, 18 * 60], soir: [18 * 60, 22 * 60] };
  const MOMENT_DEFAUT = { sport: 'soir', travail: 'matin', lecture: 'soir', social: 'soir', sante: 'matin' };
  const DUREE_DEFAUT = { sport: 75, travail: 120 };
  const DUREES = [30, 45, 60, 75, 90, 120, 150, 180];
  const PL = { etape: 1, jours: [], besoins: [], plan: null, decoches: {}, jour: null };

  // Les jours à planifier : la semaine prochaine le week-end, sinon ce qu'il reste de la semaine (à partir de demain)
  function joursCibles() {
    const auj = aujourdhui(), j = parse(auj).getDay();
    if (j === 0 || j === 6) { const l = lundiDe(decaler(auj, j === 0 ? 1 : 2)); return Array.from({ length: 7 }, (_, i) => decaler(l, i)); }
    const l = lundiDe(auj), r = [];
    for (let i = 0; i < 7; i++) { const k = decaler(l, i); if (k > auj) r.push(k); }
    return r;
  }
  const formeIds = () => S.ascension && Array.isArray(S.ascension.catsForme) ? S.ascension.catsForme : ['sport'];
  const estForme = id => formeIds().includes(id);
  // Ce que Mehdi fait d'habitude dans une catégorie (60 derniers jours) : le nom, la durée, le moment
  function habitudesCat(id) {
    const depuis = decaler(aujourdhui(), -60), titres = {}, moments = { matin: 0, aprem: 0, soir: 0 }, durees = [];
    S.elements.forEach(el => {
      if (el.type !== 'tache' || el.cat !== id) return;
      Object.keys(el.faits).forEach(k => {
        if (k < depuis) return;
        titres[el.titre] = (titres[el.titre] || 0) + 1;
        durees.push(el.fin - el.debut);
        const m = el.flou ? el.moment : momentDe(el.debut); if (m) moments[m]++;
      });
    });
    const titre = Object.keys(titres).sort((a, b) => titres[b] - titres[a])[0] || cat(id).nom;
    durees.sort((a, b) => a - b);
    const med = durees.length ? durees[Math.floor(durees.length / 2)] : DUREE_DEFAUT[id] || 60;
    const duree = DUREES.reduce((best, d) => Math.abs(d - med) < Math.abs(best - med) ? d : best, 60);
    const total = moments.matin + moments.aprem + moments.soir;
    const moment = total >= 2 ? Object.keys(moments).sort((a, b) => moments[b] - moments[a])[0] : MOMENT_DEFAUT[id] || 'soir';
    return { titre, duree, moment, appris: total >= 2 };
  }
  function besoinsSemaine(jours) {
    const auj = aujourdhui(), l = lundiDe(jours[0]), besoins = [];
    const cime = S.ascension && S.ascension.cimes.find(c => c.mesure === 'seances' && c.trimestre === trimestreDe(jours[0]).id);
    catsActives().filter(c => c.objectif > 0).forEach(c => {
      const deja = l <= auj ? faitsCat(c.id, l, auj) : 0;
      const prevus = jours.reduce((n, k) => n + duJour(k).filter(o => o.el.type === 'tache' && o.el.cat === c.id && !o.fait && !S.partis[o.cle]).length, 0);
      let vise = c.objectif, pourquoi = `Ton objectif : ${c.objectif} fois par semaine${prevus ? ` · ${prevus} déjà ${prevus > 1 ? 'prévues' : 'prévue'}` : ''}`;
      if (cime && estForme(c.id) && c.id === formeIds()[0]) {
        const p = progresCime(cime, auj), semaines = Math.max(1, Math.ceil((ecart(l, p.t.fin) + 1) / 7)), reste = Math.max(0, cime.cible - p.v);
        const parSem = Math.ceil(reste / semaines);
        if (parSem >= vise) { vise = parSem; pourquoi = `Encore ${pluriel(reste, 'séance')} en ${pluriel(semaines, 'semaine')} pour tenir ${cime.cible}`; }
      }
      const n = Math.max(0, vise - deja - prevus);
      if (!n) return;
      const h = habitudesCat(c.id);
      besoins.push({ id: 'c-' + c.id, genre: 'cat', cat: c.id, titre: h.titre, n, duree: h.duree, moment: h.moment, on: true, pourquoi, appris: h.appris });
    });
    (S.priorites[l] || []).forEach(p => {
      const deja = jours.some(k => duJour(k).some(o => o.el.titre.toLowerCase() === p.titre.toLowerCase()));
      if (deja) return;
      const r = typeof comprendre === 'function' ? comprendre(p.titre) : {};
      const c = r.cat || (catsActives().find(x => x.id === 'travail') || catsActives()[0]).id;
      besoins.push({ id: 'p-' + p.id, genre: 'prio', cat: c, titre: p.titre, n: 1, duree: r.duree || 60, moment: habitudesCat(c).moment, on: true, pourquoi: 'Ta priorité de la semaine' });
    });
    S.aCaser.forEach(x => besoins.push({ id: 'a-' + x.id, genre: 'caser', caser: x.id, cat: cat(x.cat).id, titre: x.titre, n: 1, duree: x.duree || 60, moment: habitudesCat(cat(x.cat).id).moment, on: true, pourquoi: 'À caser' }));
    return besoins;
  }

  // La proposition
  function proposerSemaine(jours, besoins) {
    const plafond = S.reglages.plafond, etat = {}, evites = [], nonPlaces = [];
    const sportLe = k => etat[k] ? etat[k].sport : duJour(k).some(o => o.el.type === 'tache' && estForme(o.el.cat) && !S.partis[o.cle]);
    jours.forEach(k => {
      const occs = duJour(k).filter(o => !o.el.flou && !S.partis[o.cle]);
      etat[k] = { occ: occs.map(o => [o.el.debut, o.el.fin, o.el.titre, o.el.type]), charge: minutesPrevues(k), cats: {}, ev: occs.filter(o => o.el.type === 'evenement'),
        sport: occs.some(o => o.el.type === 'tache' && estForme(o.el.cat)) };
      etat[k].lourd = etat[k].charge >= plafond * .8;
      if (etat[k].lourd) evites.push(`${cap(jourLong(k).split(' ')[0])} est déjà à ${duree(etat[k].charge)}, je n'y ajoute rien`);
    });
    const items = [];
    besoins.forEach(b => { if (b.on) for (let i = 0; i < b.n; i++) items.push(b); });
    items.sort((a, b) => (estForme(b.cat) - estForme(a.cat)) || b.duree - a.duree);
    const props = [];
    const essayer = (b, k, fen) => {
      const [a, z] = FENETRES[fen];
      const t = premierLibre(b.duree, a, z, etat[k].occ);
      if (t == null) return null;
      const avant = etat[k].occ.find(([, f, , type]) => f === t && type !== 'libre');
      const pourquoi = avant ? `Juste après « ${avant[2]} »` : fen === b.moment ? (b.genre === 'cat' && b.appris ? 'Ton moment habituel' : `${CONFIG.moments[fen].nom} libre`) : `Le ${fen === 'aprem' ? 'l\'après-midi' : fen} est plus libre ce jour-là`;
      return { b, k, debut: t, fin: t + b.duree, pourquoi };
    };
    items.forEach(b => {
      const forme = estForme(b.cat);
      const ok = jours.filter(k => !etat[k].lourd && etat[k].charge + b.duree <= plafond && !(forme && (sportLe(k) || sportLe(decaler(k, -1)) || sportLe(decaler(k, 1)))))
        .sort((x, y) => (etat[x].cats[b.cat] || 0) - (etat[y].cats[b.cat] || 0) || etat[x].charge - etat[y].charge || (x < y ? -1 : 1));
      let p = null;
      for (const k of ok) {                                     // d'abord le moment habituel, jour après jour
        p = essayer(b, k, b.moment);
        if (p) break;
        const ev = etat[k].ev.find(o => o.el.debut < FENETRES[b.moment][1] && o.el.fin > FENETRES[b.moment][0]);
        if (ev && forme) { const t = `Pas de ${b.titre.toLowerCase()} ${jourLong(k).split(' ')[0]} (${ev.el.titre.toLowerCase()})`; if (!evites.includes(t)) evites.push(t); }
      }
      if (!p) for (const k of ok) { for (const f of ['matin', 'aprem', 'soir'].filter(f => f !== b.moment)) { p = essayer(b, k, f); if (p) break; } if (p) break; }
      if (!p) { nonPlaces.push(b); return; }
      props.push(p);
      const e = etat[p.k];
      e.occ.push([p.debut, p.fin, b.titre, 'propose']); e.charge += b.duree; e.cats[b.cat] = (e.cats[b.cat] || 0) + 1;
      if (forme) e.sport = true;
    });
    if (items.some(b => estForme(b.cat))) evites.push('jamais de sport deux jours de suite');
    props.sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : a.debut - b.debut);
    return { props, evites, nonPlaces, etat };
  }

  // ----- La feuille -----
  const PLD = $('#planifier');
  function ouvrirPlanifier() {
    PL.etape = 1; PL.jours = joursCibles(); PL.besoins = besoinsSemaine(PL.jours); PL.decoches = {}; PL.plan = null; PL.jour = null;
    renderPlanifier();
    PLD.showModal();
  }
  const texteJours = j => j.length === 7 ? `Semaine du ${parse(j[0]).getDate()} au ${fmt(j[6], { day: 'numeric', month: 'long' })}` : j.length ? `Jusqu'à dimanche · ${fmt(j[0], { weekday: 'short', day: 'numeric' })} → ${fmt(j[j.length - 1], { weekday: 'short', day: 'numeric' })}` : 'La semaine est finie';
  function renderPlanifier(focus) {
    PLD.innerHTML = PL.etape === 1 ? etapeBesoins() : etapeProposition();
    const f = focus && PLD.querySelector(`[data-focus="${focus}"]`); if (f) f.focus();
  }
  function etapeBesoins() {
    const B = PL.besoins, cats = B.filter(b => b.genre === 'cat'), autres = B.filter(b => b.genre !== 'cat');
    const n = B.reduce((t, b) => t + (b.on ? b.n : 0), 0), min = B.reduce((t, b) => t + (b.on ? b.n * b.duree : 0), 0);
    const ligne = (b, i) => {
      const c = cat(b.cat);
      return `<div class="carte pl-besoin" style="--c:${c.couleur}">
        <span class="pl-ic" aria-hidden="true">${esc(c.icone)}</span>
        <span class="pl-quoi"><b>${esc(b.titre)}</b><small>${esc(b.pourquoi)}</small></span>
        <span class="pl-pas" role="group" aria-label="${esc(b.titre)} : combien cette semaine"><button type="button" data-pl-moins="${i}" aria-label="Une de moins" data-focus="plm${i}">−</button><b aria-live="polite">${b.n}</b><button type="button" data-pl-plus="${i}" aria-label="Une de plus" data-focus="plp${i}">+</button></span>
        <span class="pl-puces"><button type="button" class="pl-puce cat" data-pl-duree="${i}" data-focus="pld${i}" aria-label="Durée : ${duree(b.duree)}. Changer">${duree(b.duree)}</button><button type="button" class="pl-puce" data-pl-moment="${i}" data-focus="plmo${i}" aria-label="Moment : ${CONFIG.moments[b.moment].nom}. Changer">${CONFIG.moments[b.moment].nom}</button>${estForme(b.cat) ? '<span class="pl-puce fixe">Jamais 2 jours de suite</span>' : ''}</span></div>`;
    };
    return `
      <div class="f-haut"><button type="button" class="f-icone" data-fermer aria-label="Fermer">${ICONE.croix}</button><h2 id="pl-titre">Planifier ma semaine</h2><span></span></div>
      <div class="f-corps">
        <p class="pl-sur">${esc(texteJours(PL.jours))}</p>
        <p class="pl-intro">Dis ce que tu veux gravir. Je te propose où le placer, tu valides.</p>
        ${cats.length ? `<p class="pl-etiquette">Pour tes objectifs</p>${cats.map(b => ligne(b, B.indexOf(b))).join('')}` : ''}
        ${autres.length ? `<p class="pl-etiquette">Ta priorité · À caser</p><div class="carte pl-autres">${autres.map(b => { const i = B.indexOf(b);
          return `<div class="pl-autre" style="--c:${cat(b.cat).couleur}"><i aria-hidden="true"></i><span class="pl-quoi"><b>${esc(b.titre)}</b><small>${duree(b.duree)}</small></span><span class="pl-tag">${b.genre === 'prio' ? 'Priorité' : 'À caser'}</span>${rondCoche('pl' + i, b.on, `${b.titre} : ${b.on ? 'à placer' : 'pas cette semaine'}`, 'data-pl-on')}</div>`; }).join('')}</div>` : ''}
        ${!B.length ? '<p class="carte vide">Tes objectifs de la semaine sont déjà prévus, et rien n\'attend dans « À caser ». Belle semaine.</p>' : ''}
      </div>
      <div class="f-pied"><p class="pl-resume"><b>${pluriel(n, 'étape')}</b> · ${duree(min)} sur la semaine · plafond ${duree(S.reglages.plafond)} par jour</p>
        <button type="button" class="bouton pl-go" data-pl="proposer"${n && PL.jours.length ? '' : ' disabled'}><span class="prisme-rond" aria-hidden="true">${ICONE.etincelle}</span>Proposer ma semaine</button></div>`;
  }
  function etapeProposition() {
    const P = PL.plan = PL.plan || proposerSemaine(PL.jours, PL.besoins), J = PL.jours;
    if (!PL.jour) PL.jour = (P.props[0] || {}).k || J[0];
    const actifs = P.props.filter((p, i) => !PL.decoches[i]);
    const min = actifs.reduce((t, p) => t + p.fin - p.debut, 0);
    // Les barres de charge, jour par jour
    const plafond = S.reglages.plafond, haut = m => Math.round(6 + Math.min(1.15, m / plafond) * 40);
    const barres = J.map((k, j) => {
      const avant = minutesPrevues(k), ajout = actifs.filter(p => p.k === k).reduce((t, p) => t + p.fin - p.debut, 0), sel = k === PL.jour;
      return `<button type="button" class="pl-jour${sel ? ' choisi' : ''}${avant >= plafond * .8 ? ' lourd' : ''}" data-pl-jour="${k}" aria-pressed="${sel}" data-focus="plj${k}" aria-label="${jourLong(k)} : ${duree(avant)} prévues${ajout ? `, plus ${duree(ajout)} proposées` : ''}">
        <span class="pl-barre" aria-hidden="true"><i class="pl-ajout" style="height:${ajout ? haut(avant + ajout) - haut(avant) : 0}px"></i><i class="pl-avant" style="height:${haut(avant)}px"></i></span>
        <small aria-hidden="true">${JOURS_COURTS[(parse(k).getDay() + 6) % 7]} ${parse(k).getDate()}</small></button>`;
    }).join('');
    // La semaine heure par heure
    const W = 310 / J.length, X0 = 40, Y = m => 8 + (Math.max(7 * 60, Math.min(23 * 60, m)) - 7 * 60) / 60 * 15;
    let svg = `<rect x="${(X0 + J.indexOf(PL.jour) * W).toFixed(1)}" y="5" width="${W.toFixed(1)}" height="246" rx="12" fill="#7b6bff" fill-opacity=".07"/>`;
    [7, 12, 18, 23].forEach(h => { svg += `<path d="M40 ${Y(h * 60).toFixed(1)}H352" stroke="#16151c" stroke-opacity=".07"/>`; });
    J.forEach((k, j) => duJour(k).filter(o => !o.el.flou && !S.partis[o.cle]).forEach(o => {
      const x = X0 + j * W + 2.5, y = Y(o.el.debut), h = Math.max(8, Y(o.el.fin) - y);
      svg += o.el.type === 'evenement' ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(W - 5).toFixed(1)}" height="${h.toFixed(1)}" rx="7" fill="#fff" stroke="#9a97ab" stroke-width="1.2" stroke-dasharray="3 3"/>`
        : `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(W - 5).toFixed(1)}" height="${h.toFixed(1)}" rx="7" fill="${look(o.el).couleur}" fill-opacity=".85"/>`;
    }));
    P.props.forEach((p, i) => {
      if (PL.decoches[i]) return;
      const j = J.indexOf(p.k), x = X0 + j * W + 2.5, y = Y(p.debut), h = Math.max(8, Y(p.fin) - y), cx = x + (W - 5) / 2, cy = y + h / 2, r = Math.min(6.5, h / 2 - 1);
      svg += `<g class="pl-prop" style="animation-delay:${(.2 + i * .05).toFixed(2)}s"><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(W - 5).toFixed(1)}" height="${h.toFixed(1)}" rx="7" fill="#fff" fill-opacity=".8" stroke="url(#pl-prisme)" stroke-width="1.6" stroke-dasharray="4 3"/>
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${cat(p.b.cat).couleur}"/><path d="M${(cx - 3).toFixed(1)} ${cy.toFixed(1)}H${(cx + 3).toFixed(1)}M${cx.toFixed(1)} ${(cy - 3).toFixed(1)}V${(cy + 3).toFixed(1)}" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></g>`;
    });
    const duJourChoisi = P.props.map((p, i) => [p, i]).filter(([p]) => p.k === PL.jour);
    return `
      <div class="f-haut"><button type="button" class="f-icone" data-pl="retour" aria-label="Revenir à ce que je veux gravir">${ICONE.gauche}</button><h2 id="pl-titre">Ta semaine proposée</h2><button type="button" class="f-icone" data-fermer aria-label="Fermer">${ICONE.croix}</button></div>
      <div class="f-corps">
        <p class="pl-sur">${pluriel(actifs.length, 'étape')} · ${duree(min)} · ${J.some(k => minutesPrevues(k) + actifs.filter(p => p.k === k).reduce((t, p) => t + p.fin - p.debut, 0) > plafond) ? 'au-dessus du plafond un jour' : 'sous ton plafond'}</p>
        <div class="pl-jours" role="group" aria-label="La charge de chaque jour" style="--n:${J.length}">${barres}</div>
        <div class="carte pl-grille" aria-hidden="true"><svg viewBox="0 0 358 256" preserveAspectRatio="none"><defs><linearGradient id="pl-prisme" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b8b"/><stop offset=".35" stop-color="#ffb547"/><stop offset=".65" stop-color="#5ee0c0"/><stop offset="1" stop-color="#7b6bff"/></linearGradient></defs>${svg}</svg>
          ${[7, 12, 18, 23].map(h => `<span style="top:${(Y(h * 60) - 7).toFixed(0)}px">${h} h</span>`).join('')}</div>
        <div class="carte pl-detail" role="group" aria-labelledby="pl-jour-titre">
          <p class="pl-etiquette" id="pl-jour-titre">${esc(cap(jourLong(PL.jour)))} · ${duJourChoisi.length ? pluriel(duJourChoisi.length, 'étape proposée', 'étapes proposées') : 'rien de proposé'}</p>
          ${duJourChoisi.map(([p, i]) => { const on = !PL.decoches[i];
            return `<div class="pl-prop-ligne${on ? '' : ' off'}" style="--c:${cat(p.b.cat).couleur}"><span class="pl-heure" aria-hidden="true">${hhmm(p.debut)}</span>
              <span class="pl-quoi"><b>${esc(p.b.titre)} · ${duree(p.fin - p.debut)}</b><small>${esc(p.pourquoi)}</small></span>${rondCoche('pp' + i, on, `${p.b.titre}, ${jourLong(p.k)} à ${hhmm(p.debut)} : ${on ? 'retenue' : 'écartée'}`, 'data-pl-coche')}</div>`; }).join('')}
          ${P.evites.length ? `<p class="pl-evite"><b>Ce que j'ai évité :</b> ${esc(P.evites.join(' ; '))}.</p>` : ''}
          ${P.nonPlaces.length ? `<p class="pl-evite non">Pas de place pour ${esc(etET(P.nonPlaces.map(b => `« ${b.titre} »`)))} sans dépasser ton plafond.</p>` : ''}
        </div>
      </div>
      <div class="f-pied"><div class="rc-boutons"><button type="button" class="bouton secondaire" data-pl="retour">Ajuster</button>
        <button type="button" class="bouton pl-go" data-pl="poser"${actifs.length ? '' : ' disabled'}><span class="prisme-rond" aria-hidden="true">${ICONE.etincelle}</span>${actifs.length === 1 ? 'Poser l\'étape' : `Poser les ${actifs.length} étapes`}</button></div></div>`;
  }
  PLD.addEventListener('click', e => {
    const d = (e.target.closest('button') || {}).dataset || {};
    const B = PL.besoins;
    if (d.plMoins) { const b = B[+d.plMoins]; b.n = Math.max(0, b.n - 1); return renderPlanifier('plm' + d.plMoins); }
    if (d.plPlus) { const b = B[+d.plPlus]; b.n = Math.min(7, b.n + 1); return renderPlanifier('plp' + d.plPlus); }
    if (d.plDuree) { const b = B[+d.plDuree], i = DUREES.indexOf(b.duree); b.duree = DUREES[(i + 1) % DUREES.length]; return renderPlanifier('pld' + d.plDuree); }
    if (d.plMoment) { const b = B[+d.plMoment], l = ['matin', 'aprem', 'soir']; b.moment = l[(l.indexOf(b.moment) + 1) % 3]; return renderPlanifier('plmo' + d.plMoment); }
    if (d.plOn) { const b = B[+d.plOn.slice(2)]; b.on = !b.on; return renderPlanifier('pl-on' + d.plOn); }
    if (d.plJour) { PL.jour = d.plJour; return renderPlanifier('plj' + d.plJour); }
    if (d.plCoche) { const i = +d.plCoche.slice(2); PL.decoches[i] = !PL.decoches[i]; return renderPlanifier('pl-coche' + d.plCoche); }
    if (d.pl === 'proposer') { PL.etape = 2; PL.plan = null; PL.decoches = {}; PL.jour = null; renderPlanifier(); const t = PLD.querySelector('#pl-titre'); if (t) { t.tabIndex = -1; t.focus(); } return; }
    if (d.pl === 'retour') { PL.etape = 1; return renderPlanifier(); }
    if (d.pl === 'poser') return poserSemaine();
  });
  function poserSemaine() {
    const P = PL.plan, actifs = P.props.filter((p, i) => !PL.decoches[i]);
    if (!actifs.length) return;
    actifs.forEach(p => {
      S.elements.push({ id: uid(), type: 'tache', titre: p.b.titre, cat: p.b.cat, date: p.k, debut: p.debut, fin: p.fin, flou: false, moment: null, finLe: null, rep: null, exceptions: {}, faits: {}, objectif: null, creeLe: Date.now() });
      if (p.b.genre === 'caser') S.aCaser = S.aCaser.filter(x => x.id !== p.b.caser);
    });
    S.semainePlanifiee = lundiDe(PL.jours[0]);
    sauver(); PLD.close(); U.garderDefilement = true; render();
    dire(`${pluriel(actifs.length, 'étape posée', 'étapes posées')} dans ton agenda. Bonne semaine !`);
  }
  // Une invitation : le week-end et le lundi, tant que la semaine n'est pas planifiée
  const planifierAttendu = () => { const j = parse(aujourdhui()).getDay(), J = joursCibles(); return (j === 0 || j === 6 || j === 1) && J.length > 0 && S.semainePlanifiee !== lundiDe(J[0]); };
  const cartePlanifier = () => `<button type="button" class="carte pl-invite" data-action="planifier" data-focus="planifier"><span class="prisme-rond" aria-hidden="true">${ICONE.etincelle}</span>
    <span><b>Planifier ma semaine</b><small>Je te propose où placer tes séances, tes blocs et ta priorité</small></span>${ICONE.fleche}</button>`;
  // Pour les tests automatiques : la proposition en cours, ses chevauchements et ses jours au-dessus du plafond
  window.__planActuel = () => {
    if (!PL.plan) return null;
    const P = PL.plan.props; let chev = 0, dessus = 0;
    PL.jours.forEach(k => {
      const occ = duJour(k).filter(o => !o.el.flou && !S.partis[o.cle]).map(o => [o.el.debut, o.el.fin]), l = P.filter(x => x.k === k);
      l.forEach((x, i) => { if (occ.some(([a, b]) => x.debut < b && x.fin > a) || l.some((y, j) => j !== i && x.debut < y.fin && x.fin > y.debut)) chev++; });
      if (minutesPrevues(k) + l.reduce((t, x) => t + x.fin - x.debut, 0) > S.reglages.plafond) dessus++;
    });
    return { props: P.map(x => ({ k: x.k, debut: x.debut, fin: x.fin, cat: x.b.cat, titre: x.b.titre })), chevauchements: chev, auDessus: dessus };
  };
