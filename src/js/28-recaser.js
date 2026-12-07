  // ---------- Ma journée a dérapé (édition 42) ----------
  // Une étape à heure fixe est passée sans être faite, ou l'étape commencée déborde : l'accueil le dit,
  // et « Recaser la suite » propose trois façons (au mieux, tout décaler, alléger). Rien ne bouge sans validation ;
  // les rendez-vous et les moments pour soi ne bougent jamais ; chaque changement se décoche.
  const FIN_TACHES = 23 * 60;                                   // on ne place pas de tâche au-delà de 23 h
  const RCS = { mode: 'mieux', plan: null, decoches: {} };
  const etET = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1];
  const quart = m => Math.ceil(m / 15) * 15;

  function retards(k = aujourdhui(), now = minNow()) {
    const e = enCours();
    const occs = duJour(k).filter(o => o.el.type === 'tache' && !o.el.flou && !o.fait && !S.partis[o.cle] && !(e && e.o.cle === o.cle));
    const passes = occs.filter(o => o.el.fin <= now);
    const deborde = e && !e.o.el.flou && now > e.o.el.fin + 20 ? e.o : null;
    const bouscules = deborde ? occs.filter(o => o.el.fin > now && o.el.debut < now + 15) : [];
    return { passes, deborde, bouscules, aPlacer: passes.concat(bouscules).sort((a, b) => a.el.debut - b.el.debut) };
  }
  // Ce qui déclenche la carte de l'accueil (sauf si « Plus tard » a déjà été touché pour ces étapes)
  function derapage() {
    const k = aujourdhui(), r = retards(k);
    if (!r.aPlacer.length) return null;
    const vu = S.derapeVu && S.derapeVu.jour === k ? S.derapeVu.cles : [];
    return r.aPlacer.every(o => vu.includes(o.cle)) ? null : r;
  }
  function carteDerape(r) {
    const now = minNow(), n = r.aPlacer.length, noms = r.passes.map(o => o.el.titre);
    const texte = r.passes.length ? `${etET(noms.map(t => `« ${t} »`))} ${r.passes.length > 1 ? 'sont passées' : 'est passée'}. Je peux recaser la suite sans toucher à tes rendez-vous.`
      : `« ${r.deborde.el.titre} » déborde : la suite est bousculée. Je peux la recaser sans toucher à tes rendez-vous.`;
    return `<section class="carte derape" aria-labelledby="dr-titre">
      <div class="dr-haut"><span class="dr-ic" aria-hidden="true">${ICONE.recaser}</span>
        <span><small>${hhmm(now)} · ${r.passes.length ? pluriel(r.passes.length, 'étape') + ' en retard' : 'ça déborde'}</small><h2 id="dr-titre">Ta journée a dérapé</h2></span></div>
      <p>${esc(texte)}</p>
      <div class="dr-boutons"><button type="button" class="bouton" data-action="recaser" data-focus="recaser"><span class="prisme-rond" aria-hidden="true">${ICONE.recaser}</span>Recaser la suite</button>
        <button type="button" class="lien fort" data-action="derape-plus-tard" data-focus="plus-tard">Plus tard</button></div></section>`;
  }
  function derapePlusTard() {
    const k = aujourdhui(), r = retards(k);
    S.derapeVu = { jour: k, cles: r.aPlacer.map(o => o.cle) };
    sauver(); U.garderDefilement = true; render();
    dire('D\'accord. Le bouton « Recaser » reste dans ton itinéraire.');
  }

  // ----- Les créneaux -----
  const chevauche = (a, b, l) => l.some(([x, y]) => a < y && b > x);
  function premierLibre(d, depuis, jusqua, occupes) {
    for (let t = quart(depuis); t + d <= jusqua; t += 15) {
      const gene = occupes.find(([x, y]) => t < y && t + d > x);
      if (!gene) return t;
      t = quart(gene[1]) - 15;
    }
    return null;
  }
  // Ce qui occupe une journée et ne bouge pas : rendez-vous, moments pour soi, étapes à heure fixe (sauf celles qu'on déplace)
  function occupesDu(k, sauf) {
    return duJour(k).filter(o => !o.el.flou && !sauf.includes(o.cle) && !S.partis[o.cle] && !(o.el.type === 'tache' && o.fait)).map(o => [o.el.debut, o.el.fin]);
  }
  // Demain : à la même heure si c'est libre, sinon le premier créneau libre entre 8 h et 22 h, sans dépasser le plafond
  function placeDemain(o, d, ajouts) {
    const k = decaler(aujourdhui(), 1), occ = occupesDu(k, []).concat(ajouts[k] || []);
    const charge = minutesPrevues(k) + (ajouts[k] || []).reduce((t, [a, b]) => t + b - a, 0);
    if (charge + d > S.reglages.plafond) return null;
    const meme = !chevauche(o.el.debut, o.el.debut + d, occ) && o.el.debut >= 7 * 60 && o.el.debut + d <= 22 * 60 ? o.el.debut : null;
    const t = meme != null ? meme : premierLibre(d, 8 * 60, 22 * 60, occ);
    if (t == null) return null;
    (ajouts[k] = ajouts[k] || []).push([t, t + d]);
    return { k, debut: t, fin: t + d };
  }

  // ----- Les trois façons -----
  function planRecaser(mode) {
    const k = aujourdhui(), now = minNow(), r = retards(k, now), e = enCours();
    const depart = quart(now + 10), aBouger = r.aPlacer.map(o => o.cle);
    const occupes = occupesDu(k, aBouger.concat(e ? [e.o.cle] : []));
    if (e) occupes.push([e.o.el.debut, Math.max(e.o.el.fin, now + 15)]);
    const changes = [], ajouts = {};
    const dePlace = o => o.el.fin - o.el.debut;
    const versDemainOuCaser = (o, pourquoiDemain) => {
      const p = placeDemain(o, dePlace(o), ajouts);
      if (p) changes.push({ o, genre: 'demain', k: p.k, debut: p.debut, fin: p.fin, pourquoi: pourquoiDemain });
      else changes.push({ o, genre: 'caser', pourquoi: 'Ni aujourd\'hui ni demain : je la mets à caser' });
    };
    let alerte = null;
    if (mode === 'mieux') {
      r.aPlacer.forEach((o, i) => {
        const d = dePlace(o), t = premierLibre(d, depart, FIN_TACHES, occupes);
        if (t != null) { occupes.push([t, t + d]); changes.push({ o, genre: 'deplacer', k, debut: t, fin: t + d, pourquoi: i && changes.some(c => c.genre === 'deplacer') ? 'Le créneau libre suivant' : 'Le premier créneau libre' }); }
        else versDemainOuCaser(o, `Plus de place pour ${duree(d)} d'affilée aujourd'hui`);
      });
    } else if (mode === 'decaler') {
      const fixes = duJour(k).filter(o => !o.el.flou && !S.partis[o.cle] && (o.el.type !== 'tache' || (!o.fait && o.el.debut < now && o.el.fin > now && !aBouger.includes(o.cle)))).map(o => [o.el.debut, o.el.fin]);
      if (e) fixes.push([e.o.el.debut, Math.max(e.o.el.fin, now + 15)]);
      const suite = duJour(k).filter(o => o.el.type === 'tache' && !o.el.flou && !o.fait && !S.partis[o.cle] && !(e && e.o.cle === o.cle) && !aBouger.includes(o.cle) && o.el.debut >= now);
      let curseur = depart, bloc = null, pire = null;
      r.aPlacer.concat(suite).forEach(o => {
        const d = dePlace(o);
        let t = Math.max(curseur, aBouger.includes(o.cle) ? depart : o.el.debut);
        for (let g = 0; g < 20; g++) { const gene = fixes.find(([x, y]) => t < y && t + d > x); if (!gene) break; t = gene[1]; }
        if (t + d > 24 * 60) { versDemainOuCaser(o, 'Ne tient plus aujourd\'hui'); return; }
        if (t !== o.el.debut) changes.push({ o, genre: 'deplacer', k, debut: t, fin: t + d, pourquoi: changes.length ? 'Juste après' : 'Dans l\'ordre prévu' });
        // Les enchaînements sans pause
        if (bloc && t - bloc[1] < 15) bloc[1] = t + d; else bloc = [t, t + d];
        if (!pire || bloc[1] - bloc[0] > pire[1] - pire[0]) pire = bloc.slice();
        curseur = t + d;
      });
      if (pire && pire[1] - pire[0] >= 3 * 60) alerte = `Attention : pas une minute de pause de ${hhmm(pire[0])} à ${finTexte(pire[1])}. « Au mieux » t'en laisse.`;
    } else {
      r.aPlacer.forEach(o => {
        const d = dePlace(o), t = d <= 60 ? premierLibre(d, depart, FIN_TACHES, occupes) : null;
        if (t != null) { occupes.push([t, t + d]); changes.push({ o, genre: 'deplacer', k, debut: t, fin: t + d, pourquoi: 'Le premier créneau libre' }); }
        else changes.push({ o, genre: 'caser', pourquoi: 'Je te la reproposerai en planifiant ta semaine' });
      });
      const reste = duJour(k).filter(o => o.el.type === 'tache' && !o.el.flou && !o.fait && !S.partis[o.cle] && !aBouger.includes(o.cle) && o.el.debut >= now && !(e && e.o.cle === o.cle));
      const charge = reste.reduce((t, o) => t + dePlace(o), 0) + changes.filter(c => c.genre === 'deplacer').reduce((t, c) => t + c.fin - c.debut, 0);
      if (reste.length && charge > 2 * 60) {
        const moins = reste.slice().sort((a, b) => valeur(a.el) - valeur(b.el) || dePlace(b) - dePlace(a))[0];
        changes.push({ o: moins, genre: 'partir', pourquoi: 'Tu finis plus tôt ce soir, sans regret' });
      }
    }
    // Ce qui ne bouge pas, et le bilan de la suite
    const bouge = changes.map(c => c.o.cle);
    const gardes = duJour(k).filter(o => !o.el.flou && o.el.debut >= now && !bouge.includes(o.cle) && !S.partis[o.cle] && !(o.el.type === 'tache' && o.fait));
    const suiteFinale = gardes.filter(o => o.el.type !== 'evenement').map(o => [o.el.debut, o.el.fin]).concat(changes.filter(c => c.genre === 'deplacer').map(c => [c.debut, c.fin]));
    const finJour = suiteFinale.concat(gardes.map(o => [o.el.debut, o.el.fin])).reduce((m, [, b]) => Math.max(m, b), now);
    const prevu = gardes.filter(o => o.el.type === 'tache').reduce((t, o) => t + dePlace(o), 0) + changes.filter(c => c.genre === 'deplacer').reduce((t, c) => t + c.fin - c.debut, 0);
    return { mode, changes, gardes, alerte, finJour, prevu, k };
  }

  // ----- La feuille « Recaser la suite » -----
  const RCD = $('#recaser');
  function ouvrirRecaser() {
    RCS.mode = 'mieux'; RCS.decoches = {};
    renderRecaser();
    RCD.showModal();
    const b = RCD.querySelector('[data-rc-mode][aria-checked="true"]'); if (b) b.focus();
  }
  const heureCourte = m => `${Math.floor(m / 60) % 24} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  function texteApres(c) {
    if (c.genre === 'deplacer') return heureCourte(c.debut);
    if (c.genre === 'demain') return 'Demain ' + heureCourte(c.debut);
    return c.genre === 'caser' ? 'À caser' : 'Laisser partir';
  }
  function rail(P) {
    const now = minNow(), a = Math.max(6 * 60, Math.floor(now / 60) * 60 - 60), X = m => 12 + (Math.max(a, Math.min(1440, m)) - a) / (1440 - a) * 334;
    const pill = (d, f, c, cls = '') => `<rect class="${cls}" x="${X(d).toFixed(1)}" y="66" width="${Math.max(10, X(f) - X(d)).toFixed(1)}" height="26" rx="13" fill="${c}"/>`;
    const actifs = P.changes.filter((c, i) => !RCS.decoches[i]);
    const bouges = actifs.map(c => c.o.cle);
    const gardes = duJour(P.k).filter(o => !o.el.flou && o.el.fin > a && !S.partis[o.cle] && !bouges.includes(o.cle) && !(o.el.type === 'tache' && o.fait) && !(o.el.type === 'tache' && o.el.fin <= now));
    let svg = `<rect x="10" y="62" width="338" height="34" rx="17" fill="#16151c" fill-opacity=".05"/>`;
    svg += `<path d="M${X(now).toFixed(1)} 36V104" stroke="#16151c" stroke-opacity=".5" stroke-dasharray="2 3"/>`;
    gardes.forEach(o => { svg += o.el.type === 'evenement' ? `<rect x="${X(o.el.debut).toFixed(1)}" y="66" width="${Math.max(10, X(o.el.fin) - X(o.el.debut)).toFixed(1)}" height="26" rx="13" fill="#fff" stroke="#9a97ab" stroke-width="1.3" stroke-dasharray="3 3"/>` : pill(o.el.debut, o.el.fin, look(o.el).couleur); });
    let destin = '';
    actifs.forEach((c, i) => {
      const o = c.o, avant = o.el.debut >= a, x0 = avant ? (X(o.el.debut) + X(o.el.fin)) / 2 : 9 + i * 5;
      svg += avant ? `<rect x="${X(o.el.debut).toFixed(1)}" y="68" width="${Math.max(10, X(o.el.fin) - X(o.el.debut)).toFixed(1)}" height="22" rx="11" fill="none" stroke="#ff7d5c" stroke-width="1.5" stroke-dasharray="3 3"/>` : `<rect x="2" y="68" width="14" height="22" rx="7" fill="none" stroke="#ff7d5c" stroke-width="1.5" stroke-dasharray="3 3"/>`;
      if (c.genre === 'partir') { svg += `<path d="M${(x0 - 5).toFixed(1)} 74l10 10M${(x0 + 5).toFixed(1)} 74l-10 10" stroke="#ff7d5c" stroke-width="1.6" stroke-linecap="round"/>`; return; }
      if (c.genre === 'deplacer') {
        const x1 = (X(c.debut) + X(c.fin)) / 2;
        svg += pill(c.debut, c.fin, look(o.el).couleur, 'rc-pose');
        svg += `<path class="rc-vole" d="M${x0.toFixed(1)} 64Q${((x0 + x1) / 2).toFixed(1)} ${Math.max(8, 40 - Math.abs(x1 - x0) / 6).toFixed(1)} ${x1.toFixed(1)} 64" fill="none" stroke="url(#rc-prisme)" stroke-width="2" stroke-linecap="round"/><circle class="rc-pose" cx="${x1.toFixed(1)}" cy="64" r="3.5" fill="#7b6bff"/>`;
      } else {
        svg += `<path class="rc-vole" d="M${x0.toFixed(1)} 64Q180 -6 346 36" fill="none" stroke="url(#rc-prisme)" stroke-width="2" stroke-linecap="round"/><circle class="rc-pose" cx="346" cy="36" r="3.5" fill="#7b6bff"/>`;
        destin = texteApres(c);
      }
    });
    const heures = []; for (let h = Math.ceil(a / 60); h <= 22; h += 2) heures.push(`<span style="left:${(X(h * 60) / 3.58).toFixed(1)}%">${h} h</span>`);
    return `<div class="rc-rail" aria-hidden="true"><svg viewBox="0 0 358 120" preserveAspectRatio="none"><defs><linearGradient id="rc-prisme" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6b8b"/><stop offset=".35" stop-color="#ffb547"/><stop offset=".65" stop-color="#5ee0c0"/><stop offset="1" stop-color="#7b6bff"/></linearGradient></defs>${svg}</svg>
      <span class="rc-puce retard">En retard</span>${destin ? `<span class="rc-puce destin">${esc(destin)}</span>` : ''}<div class="rc-heures">${heures.join('')}</div></div>`;
  }
  const EXPLIQUE = {
    mieux: 'Je replace ce qui est en retard dans tes créneaux libres, sans toucher à tes rendez-vous ni à ton plafond.',
    decaler: 'Tout ce qui reste glisse dans l\'ordre prévu, à la suite. Les rendez-vous restent où ils sont.',
    alleger: 'Je garde l\'essentiel et je te propose de lâcher le reste, sans regret : c\'est aussi ça, le JOMO.'
  };
  function renderRecaser(focus) {
    const P = RCS.plan = planRecaser(RCS.mode), now = minNow();
    const actifs = P.changes.filter((c, i) => !RCS.decoches[i]).length;
    const noms = P.gardes.slice(0, 4).map(o => `${o.el.titre} ${heureCourte(o.el.debut)}`);
    const reste = P.alerte || (noms.length ? `${etET(noms)} ${noms.length > 1 ? 'ne bougent pas' : 'ne bouge pas'}.` : 'Rien d\'autre n\'est prévu aujourd\'hui.');
    RCD.innerHTML = `
      <div class="f-haut"><button type="button" class="f-icone" data-fermer aria-label="Fermer">${ICONE.croix}</button><h2 id="rc-titre">Recaser la suite</h2><span></span></div>
      <div class="f-corps">
        <p class="rc-sur">${esc(cap(fmt(P.k, { weekday: 'short', day: 'numeric', month: 'short' })))} · il est ${hhmm(now)}</p>
        <div class="segments rc-modes" role="radiogroup" aria-label="Comment recaser">
          ${[['mieux', 'Au mieux'], ['decaler', 'Tout décaler'], ['alleger', 'Alléger']].map(([m, n]) => `<button type="button" role="radio" aria-checked="${RCS.mode === m}" data-rc-mode="${m}" data-focus="rcm${m}">${n}</button>`).join('')}
        </div>
        <p class="rc-explique">${EXPLIQUE[RCS.mode]}</p>
        ${rail(P)}
        ${P.changes.length ? `<div class="carte rc-liste" role="group" aria-label="Les changements proposés">${P.changes.map((c, i) => {
          const on = !RCS.decoches[i], o = c.o;
          return `<div class="rc-ligne${on ? '' : ' off'}" style="--c:${look(o.el).couleur}"><span class="rc-ic" aria-hidden="true">${esc(look(o.el).icone)}</span>
            <span class="rc-quoi"><span class="rc-l1"><b>${esc(o.el.titre)}</b><s>${heureCourte(o.el.debut)}</s><b class="rc-apres${c.genre === 'caser' || c.genre === 'partir' ? ' doux' : ''}">→ ${esc(texteApres(c))}</b></span><small>${esc(c.pourquoi)}</small></span>
            ${rondCoche('rc' + i, on, `${o.el.titre} : ${texteApres(c)}. ${on ? 'Retenu' : 'Écarté'}`, 'data-rc-coche')}</div>`; }).join('')}</div>`
          : '<p class="carte vide">Rien à recaser de cette façon.</p>'}
        <p class="rc-reste${P.alerte ? ' alerte' : ''}">${esc(reste)}</p>
      </div>
      <div class="f-pied"><p class="rc-resume">${pluriel(actifs, 'changement')} · fin à ${heureCourte(Math.min(P.finJour, 1440))} · ${duree(P.prevu)} encore prévues</p>
        <div class="rc-boutons"><button type="button" class="bouton secondaire" data-fermer>Annuler</button><button type="button" class="bouton" data-rc="valider"${actifs ? '' : ' disabled'}>${actifs === 1 ? 'Valider le changement' : `Valider les ${actifs} changements`}</button></div></div>`;
    if (focus) { const f = RCD.querySelector(`[data-focus="${focus}"], [data-rc-coche="${focus}"]`); if (f) f.focus(); }
  }
  RCD.addEventListener('click', e => {
    const m = e.target.closest('[data-rc-mode]');
    if (m) { RCS.mode = m.dataset.rcMode; RCS.decoches = {}; renderRecaser('rcm' + RCS.mode); return; }
    const c = e.target.closest('[data-rc-coche]');
    if (c) { const i = +c.dataset.rcCoche.slice(2); RCS.decoches[i] = !RCS.decoches[i]; renderRecaser(c.dataset.rcCoche); return; }
    if (e.target.closest('[data-rc="valider"]')) validerRecaser();
  });
  function validerRecaser() {
    const P = RCS.plan, faits = P.changes.filter((c, i) => !RCS.decoches[i]);
    if (!faits.length) return;
    faits.forEach(c => {
      const o = trouver(c.o.cle); if (!o) return;
      if (c.genre === 'deplacer' || c.genre === 'demain') appliquer(o, { date: c.k, debut: c.debut, fin: c.fin }, 'une');
      else if (c.genre === 'caser') { S.aCaser.push({ id: uid(), titre: o.el.titre, cat: o.el.cat, duree: Math.min(Math.max(o.el.fin - o.el.debut, 15), 240) }); supprimerOcc(o, 'une'); }
      else if (c.genre === 'partir') S.partis[o.cle] = aujourdhui();
    });
    S.derapeVu = null;
    sauver(); RCD.close(); U.garderDefilement = true; render();
    dire(`Journée recasée : ${pluriel(faits.length, 'changement')}. On repart d'ici.`);
  }
