  // ---------- Calendrier ----------
  // En-tête (style Aube) : un sur-titre (la date, la charge), le grand titre, les onglets à droite ; flèches et loupe en haut
  function vueCalendrier() {
    const v = S.vueCal === 'jour' ? 'jour' : S.vueCal === 'mois' ? 'mois' : 'semaine';
    const k = U.date, auj = aujourdhui(), pl = S.reglages.plafond;
    let sur, titre, nav, surCourant;
    if (v === 'jour') {
      const m = minutesPrevues(k);
      titre = cap(JOURS_LONGS[(parse(k).getDay() + 6) % 7]);
      sur = `${fmt(k, { day: 'numeric', month: 'long' })} · ${duree(m)} sur ${duree(pl)}`;
      nav = 'Jour'; surCourant = k === auj;
    } else if (v === 'semaine') {
      const l = lundiDe(k), la = lundiDe(auj);
      let tot = 0; for (let i = 0; i < 7; i++) tot += minutesPrevues(decaler(l, i));
      titre = l === la ? 'Cette semaine' : l === decaler(la, 7) ? 'La semaine prochaine' : l === decaler(la, -7) ? 'La semaine passée' : 'Semaine';
      const dim = decaler(l, 6), court = d => fmt(d, { month: 'short' });
      sur = `${l.slice(0, 7) === dim.slice(0, 7) ? parse(l).getDate() : parse(l).getDate() + ' ' + court(l)} – ${parse(dim).getDate()} ${court(dim)} · ${duree(tot)} prévues`;
      nav = 'Semaine'; surCourant = l === la;
    } else {
      titre = cap(parse(k).toLocaleDateString('fr-FR', { month: 'long' }));
      sur = 'Le mois';
      nav = 'Mois'; surCourant = k.slice(0, 7) === auj.slice(0, 7);
    }
    const f = nav === 'Semaine' ? 'e' : '', lum = LUMIERES[lumiereDe(minNow())];
    return `
      <header class="cal-entete cal-ciel lum-${lumiereDe(minNow())}${v === 'jour' ? ' avec-bande' : ''}" style="--ct:${lum.texte};--ct2:${lum.texte2}" data-jour="${esc(v === 'jour' ? (k === auj ? "Aujourd'hui" : jourLong(k)) : '')}">
        ${cielAgenda()}
        <div class="cal-haut">
          <p class="sur-titre" ${v === 'semaine' ? 'id="sem-sur"' : ''}>${esc(sur)}</p>
          <div class="cal-outils">
            ${surCourant ? '' : `<button type="button" class="lien fort" data-action="aujourdhui" data-focus="auj">Aujourd'hui</button>`}
            <button type="button" class="icone-bouton petit" data-nav="-1" aria-label="${nav} précédent${f}" data-focus="nav-1">${ICONE.gauche}</button>
            <button type="button" class="icone-bouton petit" data-nav="1" aria-label="${nav} suivant${f}" data-focus="nav1">${ICONE.droite}</button>
            <button type="button" class="icone-bouton petit" data-action="chercher" aria-label="Chercher" aria-keyshortcuts="/" data-focus="chercher">${ICONE.loupe}</button>
          </div>
        </div>
        <div class="cal-titre">
          <h1 id="${v === 'semaine' ? 'sem-nom' : v === 'mois' ? 'mois-nom' : 'jour-nom'}" aria-live="polite">${esc(titre)}${v === 'mois' ? ` <span class="an">${parse(k).getFullYear()}</span>` : ''}</h1>
          <div class="segments onglets-vue" role="group" aria-label="Affichage">
            <button type="button" aria-pressed="${v === 'semaine'}" data-vue-cal="semaine" data-focus="vc-semaine" aria-label="Semaine">Sem.</button>
            <button type="button" aria-pressed="${v === 'jour'}" data-vue-cal="jour" data-focus="vc-jour">Jour</button>
            <button type="button" aria-pressed="${v === 'mois'}" data-vue-cal="mois" data-focus="vc-mois">Mois</button>
          </div>
        </div>
        ${v === 'jour' ? `<div class="bande" data-balayage="jour" role="group" aria-label="La semaine : chaque jour est une montagne, plus haute quand il est chargé">${bandeSemaine(k)}</div>` : ''}
      </header>
      ${v === 'mois' ? vueMois() : v === 'jour' ? vueJour() : vueSemaine()}`;
  }

  // Mois : la grille de la maquette, avec des points sous les jours, et la liste du jour choisi en dessous
  function vueMois() {
    const k = U.date, d = parse(k), auj = aujourdhui();
    const premier = dk(new Date(d.getFullYear(), d.getMonth(), 1));
    const debut = lundiDe(premier);
    const nom = cap(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
    let cases = '';
    for (let i = 0; i < 42; i++) {
      const j = decaler(debut, i);
      if (i === 35 && j.slice(0, 7) !== k.slice(0, 7)) break;      // pas de 6e ligne vide
      const occs = duJour(j);
      const couleurs = [];
      occs.forEach(o => { const c = look(o.el).couleur; if (!couleurs.includes(c)) couleurs.push(c); });
      const charge = minutesPrevues(j) > S.reglages.plafond;
      const n = occs.length;
      cases += `<button type="button" class="jour-m${j.slice(0, 7) !== k.slice(0, 7) ? ' dehors' : ''}${j === auj ? ' auj' : ''}${charge ? ' charge' : ''}" data-choisir="${j}" aria-pressed="${j === k}" data-focus="m${j}"
        aria-label="${jourLong(j)}${j === auj ? ", aujourd'hui" : ''}${n ? ', ' + pluriel(n, 'élément') : ''}${charge ? ', journée chargée' : ''}">
        <span class="n" aria-hidden="true">${parse(j).getDate()}</span>${couleurs.length ? `<span class="pts-j" aria-hidden="true">${couleurs.slice(0, 3).map(c => `<i style="--c:${c}"></i>`).join('')}</span>` : ''}</button>`;
    }
    const occs = duJour(k), habs = S.habitudes.filter(h => habitudeDue(h, k));
    const m = minutesPrevues(k);
    return `
      <section class="carte mois-carte" aria-labelledby="mois-nom">
        <div class="mois-grille" data-balayage="mois">
          ${JOURS_COURTS.map((j, i) => `<span class="jsem" aria-hidden="true" title="${JOURS_LONGS[i]}">${j}</span>`).join('')}
          ${cases}
        </div>
      </section>
      <section aria-labelledby="jour-choisi">
        <div class="jour-liste-tete"><h2 id="jour-choisi">${k === auj ? "Aujourd'hui · " : ''}${jourLong(k)}</h2>
          <button type="button" class="lien fort" data-ouvrir-jour="${k}" data-focus="voir-jour">Voir la journée ${ICONE.fleche}</button></div>
        ${m ? `<p class="note" style="margin:-4px 2px 10px">${duree(m)} de tâches prévues${m > S.reglages.plafond ? ` · au-dessus du plafond (${duree(S.reglages.plafond)})` : ''}</p>` : ''}
        <div class="lignes">
          ${occs.map(o => ligneOcc(o, false)).join('')}
          ${habs.map(h => ligneHabitude(h, k, false)).join('')}
          ${!occs.length && !habs.length ? `<p class="carte vide">Rien de prévu ${quandJour(k)}.</p>` : ''}
        </div>
      </section>
      <button type="button" class="bouton" data-action="ajouter" data-focus="ajouter">${ICONE.plus} Ajouter une tâche</button>`;
  }

  // Jour : la grille horaire, avec les gestes (toucher un vide, appui long, glisser, poignées)
  function disposer(liste) {
    const items = liste.map(o => ({ o, d: o.el.debut, f: Math.max(o.el.fin, o.el.debut + Math.ceil(HMIN / H * 60)) })).sort((a, b) => a.d - b.d || b.f - a.f);
    const res = [];
    let groupe = [], finGroupe = -1;
    const fermer = () => { const n = Math.max(...groupe.map(g => g.col)) + 1; groupe.forEach(g => { g.n = n; res.push(g); }); groupe = []; };
    items.forEach(it => {
      if (groupe.length && it.d >= finGroupe) fermer();
      const fins = [];
      groupe.forEach(g => { fins[g.col] = Math.max(fins[g.col] || 0, g.f); });
      let c = 0;
      while (fins[c] != null && fins[c] > it.d) c++;
      it.col = c;
      groupe.push(it);
      finGroupe = Math.max(finGroupe, it.f);
    });
    if (groupe.length) fermer();
    return res;
  }
  // Un élément dans la grille (style Aube × Orbite) : une capsule de la couleur de sa catégorie, haute comme sa durée,
  // le titre et l'heure à côté, la case à droite. En cours, la capsule se remplit ; faite, elle pâlit et se coche ;
  // un événement est une capsule en pointillés, sans case.
  function bloc(g) {
    const o = g.o, el = o.el, l = look(el);
    const haut = el.debut / 60 * H, hauteur = Math.max((el.fin - el.debut) / 60 * H, HMIN);
    const court = hauteur < 58, grand = hauteur >= 92;
    const choisi = U.selection === o.cle;
    const etat = el.type === 'libre' ? etatLibre(o) : el.type === 'sansecran' ? etatSansEcran(o) : null;
    const p = S.payes[o.cle], e = S.enCours && S.enCours.cle === o.cle && !o.fait;
    const fait = el.type === 'tache' && o.fait;
    const avance = e ? Math.max(4, Math.min(100, Math.round((Date.now() - S.enCours.debut) / 6e4 / Math.max(1, el.fin - el.debut) * 100))) : 0;
    const heures = e ? 'En cours · depuis ' + hhmm(el.debut) : `${hhmm(el.debut)} – ${finTexte(el.fin)}${etat ? ' · ' + (el.type === 'libre' ? ETAT_LIBRE[etat] : ETAT_ECRAN[etat]) : el.type === 'evenement' ? ' · Événement' : ''}`;
    const detail = el.type === 'tache' ? `${esc(l.nom)}${p && p.pts ? ` · +${p.pts} gagnés` : !o.fait && prevue(o) ? ` · +${valeur(el)} pts` : ''}` : '';
    return `<div class="bloc ${el.type}${etat === 'grignote' ? ' grignote' : ''}${o.fait ? ' fait' : ''}${court ? ' court' : ''}${grand ? ' grand' : ''}${e ? ' encours' : ''}${choisi ? ' choisi' : ''}${U.repere === o.cle ? ' repere' : ''}" data-cle="${o.cle}"
        style="top:${haut}px;height:${hauteur}px;left:calc(${g.col / g.n * 100}% + 2px);width:calc(${100 / g.n}% - 4px);--c:${l.couleur}${e ? `;--avance:${avance}%` : ''}">
      <button type="button" class="b-ouvrir" data-ouvrir="${o.cle}" aria-label="${esc(description(o))}${e ? ', en cours' : ''}" data-focus="o${o.cle}"></button>
      <span class="b-capsule" aria-hidden="true"><i>${fait ? ICONE.coche : l.icone}</i></span>
      <span class="b-texte" aria-hidden="true"><small>${heures}</small><b>${esc(el.titre)}</b>${grand && detail ? `<em>${detail}</em>` : ''}</span>
      ${el.type === 'tache' ? rondCoche(o.cle, o.fait, `${el.titre} : ${o.fait ? 'faite' : 'à faire'}`, 'data-cocher') : ''}
      <span class="bord" data-bord="bas" aria-hidden="true"></span>
      ${choisi ? '<span class="poignee haut" data-bord="haut" aria-hidden="true"></span><span class="poignee bas" data-bord="bas" aria-hidden="true"></span>' : ''}
    </div>`;
  }
  function blocBrouillon(b) {
    const hauteur = Math.max((b.fin - b.debut) / 60 * H, HMIN);
    return `<div class="bloc brouillon${hauteur < 42 ? ' court' : ''}" data-brouillon="1" style="top:${b.debut / 60 * H}px;height:${hauteur}px;left:2px;width:calc(100% - 4px)">
      <button type="button" class="b-ouvrir" data-action="remplir" aria-label="Nouvelle plage de ${hhmm(b.debut)} à ${finTexte(b.fin)} : toucher pour la remplir" data-focus="brouillon"></button>
      <span class="b-capsule" aria-hidden="true"></span><span class="b-texte" aria-hidden="true"><small>${hhmm(b.debut)} – ${finTexte(b.fin)}</small><b>Nouvelle</b></span>
      <span class="poignee haut" data-bord="haut" aria-hidden="true"></span><span class="poignee bas" data-bord="bas" aria-hidden="true"></span>
    </div>`;
  }
  // Créneaux libres d'au moins une heure, entre 7 h et 23 h (à partir de maintenant aujourd'hui) : on propose d'y planifier
  function trousDuJour(k) {
    const auj = aujourdhui();
    if (k < auj) return [];
    const debutJ = k === auj ? Math.max(7 * 60, Math.ceil(minNow() / 30) * 30) : 7 * 60, finJ = 23 * 60;
    const pris = duJour(k).filter(o => !o.el.flou && o.el.type !== 'libre').map(o => [o.el.debut, Math.max(o.el.fin, o.el.debut + 30)]).sort((a, b) => a[0] - b[0]);
    const trous = [];
    let t = debutJ;
    pris.forEach(([d, f]) => { if (d - t >= 60) trous.push([t, Math.min(d, finJ)]); t = Math.max(t, f); });
    if (finJ - t >= 60) trous.push([t, finJ]);
    return trous.filter(([d, f]) => f - d >= 60 && d < finJ);
  }
  function grille(jours) {
    const auj = aujourdhui(), mn = jours.includes(auj) ? minNow() : -99;
    const seul = jours.length === 1 && !PLAGE.ajuste, k1 = jours[0];
    let h = '';
    for (let i = 1; i < 24; i++) h += `${Math.abs(i * 60 - mn) < 14 ? '' : `<div class="heure" style="top:${i * H}px">${hhmm(i * 60)}</div>`}<div class="trait-h" style="top:${i * H}px"></div>`;
    const cols = jours.map(k => {
      const blocs = disposer(duJour(k).filter(o => !o.el.flou)).map(bloc).join('');
      const br = U.brouillon && U.brouillon.k === k ? blocBrouillon(U.brouillon) : '';
      // Le fil : plein pour ce qui est passé, en pointillés pour la suite
      const passe = k < auj ? 1440 : k > auj ? 0 : mn;
      const fil = seul ? sentierJour(passe, k === auj ? mn : -1) : '';
      const fixes = duJour(k).filter(o => !o.el.flou);   // le nom d'un moment s'efface s'il tomberait sur une plage
      const moments = seul ? Object.values(CONFIG.moments).filter(m => !fixes.some(o => o.el.debut < m.a + 50 && o.el.fin > m.a - 10)).map(m => `<span class="moment-g" aria-hidden="true" style="top:${m.a / 60 * H}px">${m.nom}</span>`).join('') : '';
      // Les replats : un créneau libre d'au moins une heure, où l'on peut planifier
      const trous = seul && !U.brouillon ? trousDuJour(k).map(([d, f]) => `<button type="button" class="trou" data-planifier="${k}|${d}|${f}" style="top:${d / 60 * H + 6}px;height:${Math.round(Math.max(40, Math.min((f - d) / 60 * H - 12, 92)))}px" data-focus="t${k}${d}"
          aria-label="${duree(f - d)} de libre ${k === auj ? "aujourd'hui" : quandJour(k)} à partir de ${hhmm(d)} : planifier ici"><b>Replat · ${duree(f - d)} libre${f - d >= 120 ? 's' : ''}</b><u>${ICONE.plus}Planifier ici</u></button>`).join('') : '';
      return `<div class="colonne${k === auj ? ' auj' : ''}" data-jour="${k}">${fil}${moments}${trous}${blocs}${br}</div>`;
    }).join('');
    const ligne = mn < 0 ? '' : `<div class="maintenant" style="top:${mn / 60 * H}px"><span>${hhmm(mn)}</span></div>`;
    return `<div class="grille${seul ? ' fil-jour' : ''}">${seul ? courbesNiveau() : ''}${h}<div class="colonnes" style="--n:${jours.length}" role="group" aria-label="Grille horaire : toucher un créneau vide pour y poser une plage">${cols}</div>${ligne}</div><div class="bas-espace"></div>`;
  }
  function bandeSemaine(k) {
    const l = lundiDe(k), auj = aujourdhui(), neuve = U.semBande !== l;   // les montagnes poussent quand la semaine change
    U.semBande = l;
    return Array.from({ length: 7 }, (_, i) => {
      const d = decaler(l, i), occs = duJour(d), n = occs.length, m = minutesPrevues(d), lourd = m > S.reglages.plafond;
      const h = n ? Math.min(32, 6 + m / Math.max(60, S.reglages.plafond) * 24) : 3, pic = (34 - h).toFixed(1);
      const mont = `M2 34Q11 ${(34 - h * .35).toFixed(1)} 16 ${(34 - h * .8).toFixed(1)}L20 ${pic}L25 ${(34 - h * .7).toFixed(1)}Q31 ${(34 - h * .3).toFixed(1)} 38 34Z`;
      return `<button type="button" class="jour-b${d === auj ? ' auj' : ''}${lourd ? ' lourd' : ''}" data-aller="${d}" aria-pressed="${d === k}" data-focus="j${d}"
        aria-label="${jourLong(d)}${d === auj ? ", aujourd'hui" : ''}${n ? ', ' + pluriel(n, 'élément') + (m ? ', ' + duree(m) + ' prévues' : '') : ''}${lourd ? ', journée chargée' : ''}">
        <svg class="mont${neuve ? ' pousse' : ''}" viewBox="0 0 40 34" aria-hidden="true"><path d="${mont}" style="animation-delay:${(i * .05).toFixed(2)}s"/></svg><span aria-hidden="true">${JOURS_COURTS[i]}</span><b aria-hidden="true">${parse(d).getDate()}</b></button>`;
    }).join('');
  }
  function vueJour() {
    const k = U.date;
    return `<div class="cal-jour">
      ${duJour(k).some(o => o.el.flou) ? `<div class="flou-zone" role="group" aria-label="Dans la journée">${duJour(k).filter(o => o.el.flou).map(o => ligneOcc(o, true)).join('')}</div>` : ''}
      <div class="defile" data-defile="jour">${grille([k])}</div>
      <button type="button" class="fab" data-action="ajouter" aria-label="Ajouter une tâche" data-focus="fab">${ICONE.plus}</button>
    </div>`;
  }

  // ---------- Paysage : le calendrier seul, en plein écran (la vue en cours, en grand) ----------
  const MQ_PAYSAGE = window.matchMedia('(orientation: landscape) and (max-height: 520px)');
  const paysage = () => MQ_PAYSAGE.matches;
  function moisPaysage() {
    const k = U.date, d = parse(k), auj = aujourdhui();
    const debut = lundiDe(dk(new Date(d.getFullYear(), d.getMonth(), 1)));
    const jours = [];
    for (let i = 0; i < 42; i++) { const j = decaler(debut, i); if (i === 35 && j.slice(0, 7) !== k.slice(0, 7)) break; jours.push(j); }
    const rangs = jours.length / 7;
    // Combien de tâches tiennent dans une case : le numéro du jour (et « +N » à côté), puis une ligne par tâche
    const hApp = ($('.app') || {}).clientHeight || window.innerHeight;
    const place = Math.max(1, Math.floor(((hApp - 82) / rangs - 6 - 22) / 16));
    const cases = jours.map(j => {
      const occs = duJour(j), charge = minutesPrevues(j) > S.reglages.plafond;
      const montrees = occs.slice(0, place);
      const reste = occs.length - montrees.length;
      return `<button type="button" class="case-m${j.slice(0, 7) !== k.slice(0, 7) ? ' dehors' : ''}${j === auj ? ' auj' : ''}"${j === k ? ' aria-current="date"' : ''} data-ouvrir-jour="${j}" data-focus="pm${j}"
          aria-label="${jourLong(j)}${j === auj ? ", aujourd'hui" : ''}${occs.length ? ' : ' + occs.map(o => `${o.el.titre} à ${hhmm(o.el.debut)}${o.fait ? ', faite' : ''}`).join(' ; ') : ', rien de prévu'}${charge ? ', journée chargée' : ''}. Voir la journée">
        <span class="n" aria-hidden="true"><span>${parse(j).getDate()}</span>${reste ? `<em class="encore">+${reste}</em>` : ''}${charge ? '<i>⚠︎</i>' : ''}</span>
        ${montrees.map(o => `<span class="chip${o.fait ? ' fait' : ''}${o.el.type === 'evenement' ? ' ev' : ''}" style="--c:${look(o.el).couleur}" aria-hidden="true"><i></i>${esc(o.el.titre)}</span>`).join('')}</button>`;
    }).join('');
    return `<div class="pay-mois" style="--rangs:${rangs}" data-balayage="mois">${JOURS_LONGS.map(n => `<span class="jsem" aria-hidden="true">${n.slice(0, 3)}</span>`).join('')}${cases}</div>`;
  }
  // Téléphone couché, vue Jour : toute la journée tient à l'écran, sans défiler.
  // De 7 h à 23 h, élargi si une plage commence plus tôt ou finit plus tard ; la hauteur d'une heure s'y ajuste.
  const joursPaysage = () => S.vueCal === 'semaine' ? Array.from({ length: 7 }, (_, i) => decaler(lundiDe(U.date), i)) : [U.date];
  function reglerHeure(ajuste) {
    PLAGE.ajuste = ajuste;
    if (!ajuste) { H = CONFIG.heure; HMIN = 44; }
    else {
      const jours = joursPaysage();
      const l = [].concat(...jours.map(k => duJour(k).filter(o => !o.el.flou).map(o => o.el)));
      if (U.brouillon && jours.includes(U.brouillon.k)) l.push(U.brouillon);
      PLAGE.a = Math.min(7, ...l.map(e => Math.floor(e.debut / 60)));
      PLAGE.b = Math.max(23, ...l.map(e => Math.ceil(e.fin / 60)));
      const dispo = PLAGE.dispo || (($('.app') || {}).clientHeight || window.innerHeight) - 66;
      H = Math.max(12, (dispo - 14) / (PLAGE.b - PLAGE.a));
      HMIN = 14;
    }
    document.documentElement.style.setProperty('--H', H + 'px');
  }
  function vuePaysage() {
    const sem = S.vueCal === 'semaine', jour = S.vueCal === 'jour', k = U.date, auj = aujourdhui();
    const nomMois = cap(parse(k).toLocaleDateString('fr-FR', { month: 'long' }));
    const titre = sem ? esc('Semaine ' + texteSemaine(lundiDe(k))) : jour ? esc((k === auj ? "Aujourd'hui · " : '') + jourLong(k)) : `${esc(nomMois)} <span class="an">${parse(k).getFullYear()}</span>`;
    const nomNav = sem ? 'Semaine' : jour ? 'Jour' : 'Mois';
    const pl = S.reglages.plafond;
    let sur, courant, charge = false;
    if (jour) { const m = minutesPrevues(k); charge = m > pl; sur = `${duree(m)} sur ${duree(pl)}${charge ? ' · chargée' : ''}`; courant = k === auj; }
    else if (sem) { let tot = 0; for (const j of joursPaysage()) tot += minutesPrevues(j); sur = `${duree(tot)} prévues`; courant = lundiDe(k) === lundiDe(auj); }
    else { const n = (() => { let c = 0; const d = parse(k); for (let i = 1; i <= 31; i++) { const j = dk(new Date(d.getFullYear(), d.getMonth(), i)); if (j.slice(0, 7) !== k.slice(0, 7)) break; c += duJour(j).length; } return c; })();
      sur = n ? `${n} prévu${n > 1 ? 's' : ''} ce mois` : 'Le mois'; courant = k.slice(0, 7) === auj.slice(0, 7); }
    return `<h1 class="masque">Calendrier</h1>
      <div class="pay"${jour ? ' data-balayage="jour"' : ''}>
        <header class="pay-barre">
          <div class="pay-titre">
            <p class="sur-titre${charge ? ' charge' : ''}">${esc(sur)}</p>
            <h2 aria-live="polite">${titre}</h2>
          </div>
          <div class="segments onglets-vue" role="group" aria-label="Affichage">
            <button type="button" aria-pressed="${sem}" data-vue-cal="semaine" data-focus="vc-semaine" aria-label="Semaine">Sem.</button>
            <button type="button" aria-pressed="${jour}" data-vue-cal="jour" data-focus="vc-jour">Jour</button>
            <button type="button" aria-pressed="${!jour && !sem}" data-vue-cal="mois" data-focus="vc-mois">Mois</button>
          </div>
          <div class="cal-outils">
            <button type="button" class="lien fort${courant ? ' courant' : ''}" data-action="aujourdhui" data-focus="auj">Aujourd'hui</button>
            <button type="button" class="icone-bouton petit" data-nav="-1" aria-label="${nomNav} précédent${sem ? 'e' : ''}" data-focus="nav-1">${ICONE.gauche}</button>
            <button type="button" class="icone-bouton petit" data-nav="1" aria-label="${nomNav} suivant${sem ? 'e' : ''}" data-focus="nav1">${ICONE.droite}</button>
            <button type="button" class="icone-bouton petit" data-action="chercher" aria-label="Chercher" data-focus="chercher">${ICONE.loupe}</button>
          </div>
        </header>
        ${sem ? `<div class="sem7-tete" aria-hidden="true">${joursPaysage().map((j, i) => { const m7 = minutesPrevues(j), fl = duJour(j).filter(o => o.el.flou).length; return `<span class="${[j === auj ? 'auj' : '', j === k ? 'choisi' : '', m7 > pl ? 'charge' : ''].filter(Boolean).join(' ')}"><small>${JOURS_COURTS_3[i]}</small> <b>${parse(j).getDate()}</b>${fl ? `<i>+${fl}</i>` : ''}</span>`; }).join('')}</div>
          <div class="defile ajuste sem7" data-defile="jour">${grille(joursPaysage())}</div>`
          : jour ? `<div class="defile ajuste" data-defile="jour">${grille([k])}</div>
          <button type="button" class="fab" data-action="ajouter" aria-label="Ajouter une tâche" data-focus="fab">${ICONE.plus}</button>` : moisPaysage()}
      </div>`;
  }
