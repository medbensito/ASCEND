  // ---------- Paysage (édition 37) : ta journée est une crête que tu gravis ----------
  // Le panorama de l'accueil : la journée de 6 h à minuit. Chaque point gagné fait monter la crête après le moment où il l'a été ;
  // les pointillés montrent ce qu'il reste à gravir ; les drapeaux, les prochaines étapes ; le point blanc, c'est maintenant.
  // La lumière suit l'heure : aube, jour, crépuscule, nuit.
  const LUMIERES = {      // Prisme (édition 41) : des ciels pastel, une terre lilas ; la nuit, un indigo profond
    aube: { ciel: ['#ffcfc4', '#f7dcef', '#ece6fb'], astre: '#fff4e0', halo: '#ffb08a', loin: '#efd6ea', milieu: '#dfc3e6', pres: ['#c7a9e0', '#9f88d2'], texte: '#16151c', texte2: '#3d3a52', nom: 'aube' },
    jour: { ciel: ['#b9d3ff', '#e8dcff', '#f1ecff'], astre: '#fffbe8', halo: '#ffd27a', loin: '#dadfff', milieu: '#c5c8f7', pres: ['#aaa8f3', '#7f7ce0'], texte: '#16151c', texte2: '#3d3a52', nom: 'jour' },
    crepuscule: { ciel: ['#c9c3ff', '#ffd9d0', '#ffe9dc'], astre: '#fff0dc', halo: '#ff9d6b', loin: '#f2d2dc', milieu: '#ddb9da', pres: ['#bb9dd8', '#9073c6'], texte: '#16151c', texte2: '#3d3a52', nom: 'crépuscule' },
    nuit: { ciel: ['#121634', '#2b2a66', '#56499a'], astre: '#eef0ff', halo: '#a99bff', loin: '#3c3a7c', milieu: '#2e2c69', pres: ['#272558', '#17163b'], texte: '#ffffff', texte2: '#d9d6ff', nom: 'nuit' }
  };
  const lumiereDe = m => m >= 330 && m < 510 ? 'aube' : m >= 510 && m < 1050 ? 'jour' : m >= 1050 && m < 1230 ? 'crepuscule' : 'nuit';
  const PX = h => 20 + (h - 6) / 18 * 350;                  // heure (en heures) → abscisse du panorama (largeur 390)
  const chemin = l => l.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
  const relief = (f, a, b, pas = 4) => { const r = []; for (let x = a; x <= b; x += pas) r.push([x, f(x)]); return r; };
  const fLoin = x => 206 + 20 * Math.sin(x / 37 + .5) + 11 * Math.sin(x / 13 + 2) + 6 * Math.abs(Math.sin(x / 6.5));
  const fMilieu = x => 262 + 13 * Math.sin(x / 29 + 1.7) + 7 * Math.sin(x / 11) + 3 * Math.abs(Math.sin(x / 4.3 + 1));
  const fSol = x => 326 + 6 * Math.sin(x / 23) + 4 * Math.sin(x / 9 + 1.3);
  const sigmo = z => 1 / (1 + Math.exp(-z));

  // Les points de la journée, chacun à son heure ; et ce qui reste à gagner
  function etapesDuJour(k, now) {
    const faits = [], avenir = [], reperes = [];
    let total = 0;
    duJour(k).forEach(o => {
      const el = o.el, p = S.payes[o.cle];
      const fixe = !el.flou;
      if (el.type === 'tache') {
        if (o.fait && p && p.pts > 0) { faits.push({ m: el.debut, p: p.pts }); total += p.pts; }
        else if (!o.fait && !S.partis[o.cle]) { const v = prevue(o) ? valeur(el) : 0; avenir.push({ m: Math.max(now + 10, fixe ? el.debut : (el.moment ? CONFIG.moments[el.moment].a : now + 10)), p: v }); }
      } else if (el.type === 'libre' || el.type === 'sansecran') {
        if (p && p.pts > 0) { faits.push({ m: el.fin, p: p.pts }); total += p.pts; }
        else if (el.fin > now) avenir.push({ m: el.fin, p: CONFIG.points[el.type] });
      }
      if (fixe && !(el.type === 'evenement' && el.flou)) reperes.push(o);
    });
    S.habitudes.filter(h => habitudeDue(h, k)).forEach(h => {
      const p = S.payes[cleHab(h, k)];
      if (h.faits[k] && p && p.pts > 0) { faits.push({ m: (h.heures && h.heures[k]) || 7.5 * 60, p: p.pts }); total += p.pts; }
      else if (!h.faits[k]) avenir.push({ m: now + 15, p: ptsHabitude(h, k) });
    });
    const reste = gainDuJour(k) - total;                     // étapes d'objectifs, bonus… : au début de la journée
    if (reste > 0) faits.push({ m: 6 * 60, p: reste });
    return { faits, avenir, reperes };
  }

  function panorama() {
    const k = aujourdhui(), now = minNow(), L = LUMIERES[lumiereDe(now)], nuit = L === LUMIERES.nuit;
    const h = Math.max(6, now / 60), xn = PX(Math.min(24, h));
    const { faits, avenir, reperes } = etapesDuJour(k, now);
    const somme = l => l.reduce((a, e) => a + e.p, 0);
    const K = Math.min(.36, 95 / Math.max(1, somme(faits) + somme(avenir)));
    const monte = (x, l) => l.reduce((a, e) => a + e.p * K * sigmo((x - PX(e.m / 60)) / 5), 0);
    const yA = x => fSol(x) - monte(x, faits);
    const ecartAvenir = monte(xn, avenir);
    const y = x => x <= xn ? yA(x) : yA(x) - (monte(x, avenir) - ecartAvenir);
    const trace = (a, b) => { const r = []; for (let x = a; x < b; x += 3) r.push([x, y(x)]); r.push([b, y(b)]); return r; };
    const tout = trace(0, 390);
    // L'astre : haut dans le ciel le jour, bas sur l'horizon à l'aube et au crépuscule, la lune la nuit
    const astre = L.nom === 'jour' ? [Math.max(40, Math.min(350, PX(h))), 116 - 34 * Math.sin(Math.PI * Math.max(0, Math.min(1, (now - 510) / 540)))]
      : L.nom === 'aube' ? [Math.max(30, PX(h)), 246 - (now - 330) / 180 * 30] : L.nom === 'crépuscule' ? [Math.min(360, PX(h)), 214 + (now - 1050) / 180 * 30] : [334, 140];
    const rAstre = nuit ? 14 : L.nom === 'jour' ? 22 : 21;
    // Les repères : faites (point blanc), à venir (drapeau), événements (anneau), en cours (segment ambre)
    const e = enCours();
    let ambre = '';
    const marques = reperes.map((o, i) => {
      const el = o.el, x = PX(el.debut / 60), yy = y(x), lk = look(el);
      if (el.debut / 60 < 6 || x > 372) return '';
      if (e && e.o.cle === o.cle) { ambre = [chemin(trace(x, Math.min(PX(Math.max(el.fin, now) / 60), 380))), '#ffb547']; return ''; }
      const maintenant = !o.fait && el.debut <= now && el.fin > now && el.type !== 'evenement';     // ce qui se passe en ce moment : un segment de couleur, pas de drapeau
      if (maintenant) { if (!ambre) ambre = [chemin(trace(x, Math.min(PX(el.fin / 60), 380))), el.type === 'tache' ? '#ffb547' : lk.couleur]; return ''; }
      const pose = U.panoVu ? '' : ` style="animation-delay:${(.9 + i * .07).toFixed(2)}s"`;
      if (el.type === 'evenement') return `<circle class="pano-pose" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="4" fill="${L.pres[0]}" stroke="#e6e9f2" stroke-width="2" stroke-dasharray="2 2.5"${pose}/>`;
      if (o.fait || (el.type !== 'tache' && el.fin <= now && S.payes[o.cle])) return `<circle class="pano-pose" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="3.5" fill="#ffffff" stroke="${lk.couleur}" stroke-width="2"${pose}/>`;
      if (el.fin <= now && el.type === 'tache' && !S.partis[o.cle]) return `<g class="pano-pose"${pose}><circle class="pano-retard" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="4.5" fill="#ff7d5c" stroke="#ffffff" stroke-width="2"/></g>`;   // en retard : orange, il bat
      if (el.fin <= now) return `<circle class="pano-pose" cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="3" fill="${L.pres[1]}" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.5"${pose}/>`;   // passée, laissée partir
      return `<g class="pano-pose"${pose}><path d="M${x.toFixed(1)} ${yy.toFixed(1)}V${(yy - 20).toFixed(1)}" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/><path d="M${x.toFixed(1)} ${(yy - 20).toFixed(1)}l11 3.5l-11 3.5Z" fill="${lk.couleur}"/><circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="3" fill="${lk.couleur}" stroke="#ffffff" stroke-width="2"/></g>`;
    }).join('');
    const prochain = reperes.find(o => !o.fait && o.el.debut > now && (o.el.type === 'tache' || o.el.type === 'evenement') && PX(o.el.debut / 60) < 372);
    const xg = xn, yg = yA(xn);
    const etoiles = nuit ? Array.from({ length: 40 }, (_, i) => `<circle class="pano-scintille" cx="${(i * 89 + 13) % 390}" cy="${(i * 47 + 9) % 200}" r="${i % 4 ? .8 : 1.3}" fill="#eef0ff" style="animation-delay:${(i % 9) * .4}s"/>`).join('') : '';
    const decal = -(Date.now() / 1000 % 70).toFixed(1);
    const nuages = L.nom === 'jour' || L.nom === 'aube' ? [[40, 70, 66, 62, 0], [10, 132, 34, 125, 35]].map(([a, b, c, d, t]) => `<g class="pano-derive" filter="url(#pano-flou)" style="animation-delay:${(decal - t).toFixed(1)}s"><ellipse cx="${a}" cy="${b}" rx="46" ry="11" fill="#fff" fill-opacity=".55"/><ellipse cx="${c}" cy="${d}" rx="26" ry="10" fill="#fff" fill-opacity=".5"/></g>`).join('') : '';
    const cq = v => (v / 3.9).toFixed(2) + 'cqw';           // une coordonnée du panorama (largeur 390) en largeur du conteneur
    const gain = gainDuJour(k), P = palier();
    const xp = prochain ? PX(prochain.el.debut / 60) : 0, aDroite = xp < 170;   // l'étiquette à gauche du drapeau, ou à droite s'il est trop près du bord
    const etiquette = prochain ? `<span class="pano-etiquette${aDroite ? ' a-droite' : ''}" aria-hidden="true" style="left:${cq(aDroite ? xp + 16 : xp - 10)};top:calc(var(--pano-haut) + ${cq(y(xp) - 31)})">${hhmm(prochain.el.debut)} · ${esc(prochain.el.titre.length > 16 ? prochain.el.titre.slice(0, 15) + '…' : prochain.el.titre)}</span>` : '';
    const bonjour = now < 18 * 60 && now >= 4 * 60 ? 'Bonjour' : 'Bonsoir';
    const decrit = `Ta journée en paysage, à l'heure du ${L.nom} : ${faits.length ? `${nombre(gain)} points gagnés, la crête est montée` : 'rien de gagné pour l’instant'}${avenir.length ? `, encore ${nombre(somme(avenir))} points possibles` : ''}${prochain ? `. Prochaine étape : ${prochain.el.titre} à ${hhmm(prochain.el.debut)}` : ''}.`;
    const premiere = !U.panoVu;
    U.panoVu = true;
    return `<section class="pano lum-${lumiereDe(now)}${premiere ? ' premiere' : ''}" style="--texte:${L.texte};--texte2:${L.texte2}" aria-label="${esc(decrit)}">
      <svg class="pano-svg" viewBox="0 0 390 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs><linearGradient id="pano-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.ciel[0]}"/><stop offset=".55" stop-color="${L.ciel[1]}"/><stop offset="1" stop-color="${L.ciel[2]}"/></linearGradient>
          <radialGradient id="pano-lueur"><stop offset="0" stop-color="${L.halo}" stop-opacity=".75"/><stop offset="1" stop-color="${L.halo}" stop-opacity="0"/></radialGradient>
          <radialGradient id="pano-disque" cx=".35" cy=".35">${nuit ? `<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${L.astre}"/>` : '<stop offset="0" stop-color="#fffbe8"/><stop offset=".55" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffad5a"/>'}</radialGradient>
          <linearGradient id="pano-brume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.ciel[2]}" stop-opacity="0"/><stop offset="1" stop-color="${L.ciel[2]}" stop-opacity=".55"/></linearGradient>
          <linearGradient id="pano-terre" gradientUnits="userSpaceOnUse" x1="0" y1="210" x2="0" y2="370"><stop offset="0" stop-color="${L.pres[0]}"/><stop offset="1" stop-color="${L.pres[1]}"/></linearGradient>
          <filter id="pano-flou" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter></defs>
        <rect width="390" height="380" fill="url(#pano-ciel)"/>${etoiles}
        <circle class="pano-halo" cx="${astre[0].toFixed(1)}" cy="${astre[1].toFixed(1)}" r="78" fill="url(#pano-lueur)"/>
        <circle cx="${astre[0].toFixed(1)}" cy="${astre[1].toFixed(1)}" r="${rAstre}" fill="url(#pano-disque)"/>${nuages}
        <path d="${chemin(relief(fLoin, 0, 392))}L392 380L0 380Z" fill="${L.loin}"/><path d="${chemin(relief(fLoin, 0, 392))}" fill="none" stroke="#fff" stroke-opacity=".35"/>
        <rect y="160" width="390" height="140" fill="url(#pano-brume)"/>
        <path d="${chemin(relief(fMilieu, 0, 392))}L392 380L0 380Z" fill="${L.milieu}"/><path d="${chemin(relief(fMilieu, 0, 392))}" fill="none" stroke="#fff" stroke-opacity=".22"/>
        <path d="${chemin(tout)}L390 380L0 380Z" fill="url(#pano-terre)"/>
        ${[14, 30, 50].map((d, i) => `<path d="${chemin(tout.map(q => [q[0], q[1] + d + i * 3 * Math.sin(q[0] / 31)]))}" fill="none" stroke="#fff" stroke-opacity="${(.12 - i * .03).toFixed(2)}"/>`).join('')}
        <path class="pano-fait" d="${chemin(trace(0, xn))}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${chemin(trace(xn, 390))}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round" stroke-dasharray=".5 6"/>
        ${ambre ? `<path class="pano-segment" d="${ambre[0]}" fill="none" stroke="${ambre[1]}" stroke-width="4" stroke-linecap="round" style="filter:drop-shadow(0 0 6px ${ambre[1]})"/>` : ''}
        ${marques}
        <circle class="pano-pouls" cx="${xg.toFixed(1)}" cy="${yg.toFixed(1)}" r="6" fill="#fff"/>
        <circle class="${U.reaction ? 'pano-sursaut' : ''}" cx="${xg.toFixed(1)}" cy="${yg.toFixed(1)}" r="6.5" fill="#fff" stroke="${L.pres[1]}" stroke-width="2.5"/>
      </svg>
      <div class="pano-haut">
        <button type="button" class="avatar pano-verre" data-action="profil" aria-label="Profil et réglages" data-focus="profil">${esc((S.profil.initiales || '?').slice(0, 2))}</button>
        <button type="button" class="pano-verre pano-points" data-action="niveaux" data-focus="niveaux" aria-label="${nombre(S.points)} points, ${gain >= 0 ? 'plus ' : 'moins '}${nombre(Math.abs(gain))} aujourd'hui. Niveau ${niveauIdx() + 1}, ${esc(P.nom)}. Voir les niveaux"><span class="${U.reaction ? 'monte' : ''}">${nombre(S.points)} pts</span><i></i><span class="mono">${gain >= 0 ? '+' : '−'}${nombre(Math.abs(gain))}</span></button>
      </div>
      <div class="pano-salut" style="top:calc(var(--pano-haut) + ${cq(124)})"><p class="mono">${esc(fmt(k, { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '').toUpperCase())} · ${hhmm(now)}</p><h1>${bonjour}, ${esc(S.profil.prenom || '')}.</h1></div>
      ${etiquette}
      ${U.reaction && U.dernierGain > 0 ? `<b class="pano-plus" aria-hidden="true" style="left:${cq(xg - 14)};top:calc(var(--pano-haut) + ${cq(yg - 34)})">+${U.dernierGain}</b>` : ''}
      <div class="pano-heures" aria-hidden="true" style="top:calc(var(--pano-haut) + ${cq(339)})"><span style="left:${cq(20)}">6 H</span><span style="left:${cq(124)}">12 H</span><span style="left:${cq(240)}">18 H</span><span style="right:${cq(20)}">MINUIT</span></div>
    </section>`;
  }

  // ---------- L'Agenda en paysage (édition 38) ----------
  // Le ciel en tête : la même lumière que l'accueil, une lueur à l'heure qu'il est, deux chaînes de montagnes au loin
  function cielAgenda() {
    const now = minNow(), nom = lumiereDe(now), L = LUMIERES[nom];
    const fL = x => 30 + 9 * Math.sin(x / 37 + .5) + 5 * Math.sin(x / 13 + 2) + 3 * Math.abs(Math.sin(x / 6.5));
    const fM = x => 45 + 6 * Math.sin(x / 29 + 1.7) + 4 * Math.sin(x / 11) + 1.5 * Math.abs(Math.sin(x / 4.3 + 1));
    const lx = nom === 'nuit' ? 82 : Math.max(8, Math.min(92, (now - 330) / 900 * 84 + 8));
    const etoiles = nom === 'nuit' ? `<svg class="ciel-etoiles" viewBox="0 0 390 200" preserveAspectRatio="xMidYMin slice">${Array.from({ length: 34 }, (_, i) => `<circle class="pano-scintille" cx="${(i * 89 + 13) % 390}" cy="${(i * 47 + 9) % 190}" r="${i % 4 ? .8 : 1.2}" fill="#eef0ff" style="animation-delay:${(i % 9) * .4}s"/>`).join('')}</svg>` : '';
    return `<div class="ciel-fond" aria-hidden="true" style="background:linear-gradient(180deg, ${L.ciel[0]}, ${L.ciel[1]} 62%, ${L.ciel[2]})">${etoiles}
      <span class="ciel-lueur" style="left:${lx.toFixed(1)}%;background:radial-gradient(closest-side, ${L.halo}, transparent)"></span>
      <svg class="ciel-monts" viewBox="0 0 390 64" preserveAspectRatio="none"><path d="${chemin(relief(fL, 0, 392))}L392 64L0 64Z" fill="${L.loin}"/><path d="${chemin(relief(fM, 0, 392))}L392 64L0 64Z" fill="${L.milieu}"/></svg></div>`;
  }
  // Le sentier de la journée dans la vue Jour : plein pour ce qui est passé, en pointillés pour la suite, le grimpeur à maintenant
  function sentierJour(passe, mn) {
    const xs = m => 24 + 5 * Math.sin(m / 60 * 1.1), y = m => m / 60 * H;
    const pts = (a, b) => { const r = []; for (let m = a; m < b; m += 6) r.push([xs(m), y(m)]); r.push([xs(b), y(b)]); return r; };
    return `<svg class="sentier" width="48" height="${24 * H}" viewBox="0 0 48 ${24 * H}" aria-hidden="true">
      ${passe > 0 ? `<path class="s-fait" d="${chemin(pts(0, passe))}"/>` : ''}${passe < 1440 ? `<path class="s-avenir" d="${chemin(pts(passe, 1440))}"/>` : ''}
      ${mn >= 0 ? `<circle class="pano-pouls" cx="${xs(mn).toFixed(1)}" cy="${y(mn).toFixed(1)}" r="6" fill="#16151c"/><circle class="grimpeur" cx="${xs(mn).toFixed(1)}" cy="${y(mn).toFixed(1)}" r="6"/>` : ''}</svg>`;
  }
  // Les courbes de niveau derrière la journée : la page devient une carte
  function courbesNiveau() {
    const l = [];
    for (let k = 0; k < 24; k++) l.push(chemin(relief(x => (k + .5) * H + 7 * Math.sin(x / 42 + k * 1.3) + 3 * Math.sin(x / 17 + k), 0, 392, 6)));
    return `<svg class="courbes" viewBox="0 0 390 ${24 * H}" preserveAspectRatio="none" aria-hidden="true">${l.map(d => `<path d="${d}"/>`).join('')}</svg>`;
  }
