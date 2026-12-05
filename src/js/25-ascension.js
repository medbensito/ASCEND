  // ---------- Ascension : la vision à un an, les objectifs du trimestre, les mesures (forme, argent), l'altitude ----------
  // Données : S.ascension = { vision: { phrase, forme, argent }, devise, revenus: { lundi: montant }, faits: { lundi: horodatage },
  //   cimes: [{ id, titre, pilier, mesure, cible, trimestre: '2026-T4', creeLe }], catsForme: [id de catégorie], vu }
  // Une séance = une tâche faite ou une habitude faite dans une catégorie de forme (Sport par défaut). Les revenus se saisissent au point de la semaine.
  function nettoyerAscension() {
    const A = S.ascension = Object.assign(ascVide(), estObjet(S.ascension) ? S.ascension : {});
    A.vision = Object.assign({ phrase: '', forme: '', argent: '' }, estObjet(A.vision) ? A.vision : {});
    ['phrase', 'forme', 'argent'].forEach(k => { A.vision[k] = typeof A.vision[k] === 'string' ? A.vision[k].slice(0, 200) : ''; });
    if (!DEVISES.includes(A.devise)) A.devise = '€';
    ['revenus', 'faits'].forEach(c => { if (!estObjet(A[c])) A[c] = {}; });
    Object.keys(A.revenus).forEach(k => { const v = +A.revenus[k]; if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(v) && v >= 0) A.revenus[k] = Math.round(v * 100) / 100; else delete A.revenus[k]; });
    A.cimes = (Array.isArray(A.cimes) ? A.cimes : []).filter(c => c && c.id && PILIERS[c.pilier] && /^\d{4}-T[1-4]$/.test(c.trimestre) && +c.cible > 0);
    A.cimes.forEach(c => { c.mesure = PILIERS[c.pilier].mesure; c.cible = Math.round(+c.cible); c.titre = typeof c.titre === 'string' ? c.titre.slice(0, 80) : ''; });
    if (!Array.isArray(A.catsForme)) A.catsForme = ['sport'];
    A.catsForme = A.catsForme.filter(id => S.categories.some(c => c.id === id));
    if (!A.catsForme.length && S.categories.some(c => c.id === 'sport')) A.catsForme = ['sport'];
    // Édition 36 : l'onglet s'ouvre une fois sur l'Ascension
    if (!A.vu) { A.vu = true; S.vueObj = 'ascension'; }
  }
  const ASC = () => S.ascension;

  // ---------- Trimestres ----------
  function trimestreDe(k) {
    const d = parse(k), an = d.getFullYear(), n = Math.floor(d.getMonth() / 3) + 1;
    const debut = dk(new Date(an, (n - 1) * 3, 1)), fin = dk(new Date(an, n * 3, 0));
    return { id: `${an}-T${n}`, an, n, debut, fin, jours: ecart(debut, fin) + 1 };
  }
  const trimestreParId = id => { const [an, n] = id.split('-T').map(Number); return trimestreDe(dk(new Date(an, (n - 1) * 3, 1))); };
  const trimestreSuivant = t => trimestreDe(decaler(t.fin, 1));
  const nomTrimestre = t => `${t.n === 1 ? '1er' : t.n + 'e'} trimestre ${t.an}`;

  // ---------- Mesures ----------
  const seancesEntre = (de, a) => ASC().catsForme.reduce((n, id) => n + faitsCat(id, de, a), 0);
  // Les revenus d'une semaine sont rangés à son dimanche (le jour du point)
  function revenusEntre(de, a) {
    let t = 0;
    Object.keys(ASC().revenus).forEach(l => { const k = decaler(l, 6); if (k >= de && k <= a) t += ASC().revenus[l]; });
    return t;
  }
  const mesureEntre = (m, de, a) => m === 'revenus' ? revenusEntre(de, a) : seancesEntre(de, a);
  const montant = v => `${(Math.round(v * 100) / 100).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${ASC().devise}`;
  const enUnite = (m, v) => m === 'revenus' ? montant(v) : pluriel(Math.round(v), 'séance');
  const objectifSeances = () => ASC().catsForme.reduce((n, id) => n + (cat(id).active ? cat(id).objectif : 0), 0);
  const titreCime = c => c.titre || (c.mesure === 'revenus' ? `${montant(c.cible)} de revenus` : `${pluriel(c.cible, 'séance')} de sport`);
  const cimesDu = t => ASC().cimes.filter(c => c.trimestre === t.id);
  function progresCime(c, jusqua) {
    const t = trimestreParId(c.trimestre), fin = jusqua && jusqua < t.fin ? jusqua : t.fin;
    const v = fin < t.debut ? 0 : mesureEntre(c.mesure, t.debut, fin);
    return { v, pc: c.cible > 0 ? Math.min(1, v / c.cible) : 0, t };
  }
  // Où en est l'objectif par rapport au temps écoulé du trimestre
  function rythme(c) {
    const auj = aujourdhui(), p = progresCime(c, auj), t = p.t;
    if (auj < t.debut) return { mot: `Commence le ${fmt(t.debut, { day: 'numeric', month: 'long' })}`, cls: '', ecoule: 0, p };
    const ecoule = Math.min(1, (ecart(t.debut, auj) + 1) / t.jours);
    if (p.pc >= 1) return { mot: 'Atteint', cls: 'ok', ecoule, p };
    const ecartV = p.v - c.cible * ecoule, marge = c.cible * .05;
    if (auj > t.fin) return { mot: `Fini à ${Math.round(p.pc * 100)} %`, cls: 'retard', ecoule, p };
    if (ecartV >= marge) return { mot: 'En avance', cls: 'ok', ecoule, p };
    if (ecartV <= -marge) return { mot: `En retard de ${enUnite(c.mesure, Math.ceil(-ecartV))}`, cls: 'retard', ecoule, p };
    return { mot: 'Dans le rythme', cls: '', ecoule, p };
  }

  // ---------- Altitude ----------
  // Chaque trimestre suivi rapporte jusqu'à 1 000 m : la moyenne de ses objectifs (plafonnés à 100 %). L'altitude s'additionne de trimestre en trimestre.
  function altitude(jusqua) {
    const parT = {};
    ASC().cimes.forEach(c => { if (trimestreParId(c.trimestre).debut <= jusqua) (parT[c.trimestre] = parT[c.trimestre] || []).push(c); });
    return Math.round(Object.values(parT).reduce((s, l) => s + l.reduce((x, c) => x + progresCime(c, jusqua).pc, 0) / l.length * ALT_TRIMESTRE, 0));
  }
  // Le profil de la montagne : l'altitude chaque dimanche (26 semaines au plus), puis aujourd'hui
  function profilAltitude() {
    const auj = aujourdhui(), l = ASC().cimes.map(c => trimestreParId(c.trimestre).debut).filter(k => k <= auj).sort();
    if (!l.length) return [];
    const depart = decaler(l[0], -1), pts = [{ k: depart, alt: altitude(depart) }];
    for (let k = decaler(lundiDe(l[0]), 6); k < auj; k = decaler(k, 7)) pts.push({ k, alt: altitude(k) });
    pts.push({ k: auj, alt: altitude(auj) });
    return pts.slice(-27);
  }
  // Le sommet visé : l'altitude au début du trimestre, plus 1 000 m
  function sommetVise() {
    const t = trimestreDe(aujourdhui());
    return cimesDu(t).length ? altitude(decaler(t.debut, -1)) + ALT_TRIMESTRE : null;
  }

  // ---------- Point de la semaine ----------
  // Le dimanche, on fait le point de la semaine qui finit ; du lundi au mercredi, celui de la semaine passée s'il manque.
  function pointAttendu() {
    const A = ASC();
    if (!A.cimes.length) return null;
    const auj = aujourdhui(), j = indexJour(auj);
    if (![6, 0, 1, 2].includes(j)) return null;
    const l = j === 6 ? lundiDe(auj) : decaler(lundiDe(auj), -7);
    if (A.faits[l]) return null;
    const suivi = Math.min(...A.cimes.map(c => c.creeLe || Date.now()));
    return decaler(l, 6) >= dk(new Date(suivi)) ? l : null;
  }
  const texteSemaineCourt = l => `du ${fmt(l, { day: 'numeric', month: 'short' })} au ${fmt(decaler(l, 6), { day: 'numeric', month: 'short' })}`;

  // Une séance de plus : l'écho après avoir coché (tâche ou habitude)
  function echoSeance(catId, k) {
    if (!ASC().catsForme.includes(catId)) return '';
    const t = trimestreDe(k), c = cimesDu(t).find(x => x.mesure === 'seances');
    if (!c) return '';
    return ` · ⛰️ séance ${progresCime(c, t.fin).v}/${c.cible} du trimestre`;
  }
  // Dans la feuille d'une tâche : à quoi elle sert
  function sertA(catId, k) {
    if (!ASC().catsForme.includes(catId) || !/^\d{4}-\d{2}-\d{2}$/.test(k || '')) return '';
    const c = cimesDu(trimestreDe(k)).find(x => x.mesure === 'seances');
    return c ? ` Elle te fait monter : « ${titreCime(c)} » ce trimestre.` : '';
  }

  // ---------- Dessins ----------
  function dessinMontagne(pts, vise) {
    const W = 320, Hh = 124, bas = 112, haut = 14;
    const max = Math.max(500, vise || 0, ...pts.map(p => p.alt)) * 1.06;
    const x = i => pts.length < 2 ? W / 2 : 8 + i * (W - 26) / (pts.length - 1);
    const y = a => bas - a / max * (bas - haut);
    const ligne = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.alt).toFixed(1)}`).join('');
    const der = pts[pts.length - 1];
    return `<svg class="montagne" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="asc-fond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".16"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      ${vise ? `<line x1="0" x2="${W}" y1="${y(vise).toFixed(1)}" y2="${y(vise).toFixed(1)}" class="m-vise"/>` : ''}
      <line x1="0" x2="${W}" y1="${bas + .5}" y2="${bas + .5}" class="m-sol"/>
      ${pts.length > 1 ? `<path d="${ligne}L${x(pts.length - 1).toFixed(1)} ${bas}L${x(0).toFixed(1)} ${bas}Z" fill="url(#asc-fond)"/><path d="${ligne}" class="m-crete"/>` : ''}
      <circle cx="${x(pts.length - 1).toFixed(1)}" cy="${y(der.alt).toFixed(1)}" r="5" class="m-point"/></svg>`;
  }
  // Barres : valeurs, une ligne de cible facultative, la dernière barre mise en avant
  function dessinBarres(vals, cible, couleur, etiquettes) {
    const W = 300, Hh = 96, bas = 80, haut = 10, n = vals.length;
    const max = Math.max(1, cible || 0, ...vals) * 1.12;
    const pas = W / n, l = Math.min(18, pas * .5);
    const y = v => bas - v / max * (bas - haut);
    return `<svg class="barres" viewBox="0 0 ${W} ${Hh}" aria-hidden="true">
      <line x1="0" x2="${W}" y1="${bas + .5}" y2="${bas + .5}" class="m-sol"/>
      ${vals.map((v, i) => { const h = Math.max(v > 0 ? 3 : 0, bas - y(v)), xx = i * pas + (pas - l) / 2; return h ? `<rect x="${xx.toFixed(1)}" y="${(bas - h).toFixed(1)}" width="${l.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, l / 2)}" fill="${couleur}" opacity="${i === n - 1 ? 1 : .55}"/>` : ''; }).join('')}
      ${cible ? `<line x1="0" x2="${W}" y1="${y(cible).toFixed(1)}" y2="${y(cible).toFixed(1)}" class="m-cible"/>` : ''}
      ${etiquettes.map(([i, t]) => `<text x="${(i * pas + pas / 2).toFixed(1)}" y="${Hh - 2}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" class="m-etiq">${esc(t)}</text>`).join('')}</svg>`;
  }

  // ---------- Vue ----------
  function vueAscension() {
    const A = ASC(), auj = aujourdhui(), t = trimestreDe(auj), cimes = cimesDu(t), pt = pointAttendu();
    const pts = profilAltitude(), alt = altitude(auj), semaine = alt - altitude(decaler(lundiDe(auj), -1)), vise = sommetVise();
    const v = A.vision, aVision = v.phrase || v.forme || v.argent;
    const resteJ = ecart(auj, t.fin);
    const montagne = A.cimes.length ? `
      <section class="carte asc-montagne" aria-label="Altitude : ${nombre(alt)} mètres${semaine ? `, plus ${nombre(semaine)} mètres cette semaine` : ''}${vise ? `. Sommet du trimestre : ${nombre(vise)} mètres` : ''}">
        <div class="asc-alt" aria-hidden="true"><small class="sur-titre">Altitude</small><b>${nombre(alt)}<span> m</span></b>
          <span class="note">${semaine > 0 ? `+${nombre(semaine)} m cette semaine` : 'Chaque séance et chaque revenu te font monter'}</span></div>
        ${dessinMontagne(pts.length ? pts : [{ k: auj, alt }], vise)}
        ${vise ? `<p class="asc-vise" aria-hidden="true"><i></i>Sommet du trimestre · ${nombre(vise)} m</p>` : ''}
      </section>` : `
      <section class="carte asc-vide">
        <svg viewBox="0 0 100 60" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M6 52L26 30l9 10 20-28 11 14"/><circle cx="55" cy="6" r="3" fill="currentColor" stroke="none"/><path d="M6 57h60" stroke-width="1" opacity=".4"/></svg>
        <h2>Ta montagne t'attend</h2>
        <p>Fixe ta vision à un an, puis un à trois objectifs pour ce trimestre. Chaque séance de sport et chaque revenu te feront monter, mètre après mètre.</p>
        <button type="button" class="bouton" data-action="nouvelle-cime" data-focus="asc-go">${ICONE.plus} Mon premier objectif du trimestre</button>
      </section>`;
    return `
      ${pt ? `<button type="button" class="carte asc-point" data-action="point-semaine" data-focus="asc-pt">
        <span class="ic" aria-hidden="true">⛰️</span><span><b>Le point de la semaine</b><small>${cap(texteSemaineCourt(pt))} · tes séances et tes revenus, en une minute</small></span>${ICONE.droite}</button>` : ''}
      ${montagne}
      <section aria-labelledby="asc-vision-t">
        <div class="section-tete"><h2 id="asc-vision-t">Ma vision</h2><span class="note">dans un an</span></div>
        <button type="button" class="carte asc-vision" data-action="vision" data-focus="asc-vis" aria-label="${aVision ? 'Ma vision à un an : ' + esc([v.phrase, v.forme && 'Forme : ' + v.forme, v.argent && 'Argent : ' + v.argent].filter(Boolean).join('. ')) + '. Modifier' : 'Écrire ma vision à un an'}">
          ${aVision ? `${v.phrase ? `<q>${esc(v.phrase)}</q>` : ''}
            ${['forme', 'argent'].filter(p => v[p]).map(p => `<span class="asc-pilier"><span class="tuile" style="--c:${PILIERS[p].couleur}" aria-hidden="true">${PILIERS[p].icone}</span><span><small>${PILIERS[p].nom}</small>${esc(v[p])}</span></span>`).join('')}`
          : `<span class="asc-pilier vide"><span>Dans un an, qui es-tu ? Ta forme, ton argent… Écris-le : c'est le cap de tout le reste.</span>${ICONE.droite}</span>`}
        </button>
      </section>
      <section aria-labelledby="asc-tri-t">
        <div class="section-tete"><h2 id="asc-tri-t">Ce trimestre</h2><span class="note">${resteJ > 0 ? `encore ${pluriel(resteJ, 'jour')}` : 'dernier jour'}</span></div>
        <div class="lignes asc-cimes">${cimes.map(carteCime).join('') || '<p class="carte vide">Aucun objectif pour ce trimestre. Choisis-en un à trois : un nombre de séances, un montant de revenus.</p>'}</div>
        ${cimes.length < MAX_CIMES ? `<button type="button" class="bouton secondaire" data-action="nouvelle-cime" data-focus="asc-nc">${ICONE.plus} Objectif du trimestre</button>` : ''}
        ${ASC().cimes.some(c => c.trimestre === trimestreSuivant(t).id) ? `<p class="note">Déjà prêt pour le ${nomTrimestre(trimestreSuivant(t))} : ${cimesDu(trimestreSuivant(t)).map(c => '« ' + esc(titreCime(c)) + ' »').join(', ')}.</p>` : ''}
      </section>
      <section aria-labelledby="asc-mes-t">
        <div class="section-tete"><h2 id="asc-mes-t">Mes mesures</h2><button type="button" class="lien" data-action="mesures" data-focus="asc-reg">Régler</button></div>
        ${carteSeances()}
        ${carteRevenus()}
      </section>`;
  }
  function carteCime(c) {
    const r = rythme(c), p = r.p, pil = PILIERS[c.pilier], pc = Math.round(p.pc * 100);
    return `<button type="button" class="carte asc-cime" style="--c:${pil.couleur}" data-ouvrir-cime="${c.id}" data-focus="ci${c.id}"
        aria-label="${esc(titreCime(c))} : ${esc(enUnite(c.mesure, p.v))} sur ${esc(enUnite(c.mesure, c.cible))}, ${pc} %, ${esc(r.mot.toLowerCase())}. Ouvrir">
      <span class="haut" aria-hidden="true"><span class="tuile" style="--c:${pil.couleur}">${pil.icone}</span>
        <span class="quoi"><b>${esc(titreCime(c))}</b><small>${esc(c.mesure === 'revenus' ? `${montant(p.v)} sur ${montant(c.cible)}` : `${p.v} / ${c.cible} séances`)}</small></span>
        <span class="asc-etat ${r.cls}">${esc(r.mot)}</span></span>
      <span class="asc-barre" aria-hidden="true"><i style="width:${pc}%"></i>${r.ecoule && r.ecoule < 1 ? `<em style="left:${Math.round(r.ecoule * 100)}%"></em>` : ''}</span>
    </button>`;
  }
  function carteSeances() {
    const auj = aujourdhui(), l = lundiDe(auj), obj = objectifSeances();
    const semaines = Array.from({ length: 8 }, (_, i) => decaler(l, (i - 7) * 7));
    const vals = semaines.map(x => seancesEntre(x, decaler(x, 6)));
    const ici = vals[vals.length - 1], moy = Math.round(vals.slice(0, 7).reduce((a, b) => a + b, 0) / 7 * 10) / 10;
    return `<button type="button" class="carte asc-mesure" data-action="mesures" data-focus="asc-ms" style="--c:${PILIERS.forme.couleur}"
        aria-label="Séances de sport : ${ici} cette semaine${obj ? `, objectif ${obj}` : ''}, ${String(moy).replace('.', ',')} par semaine en moyenne sur les 7 semaines d'avant. Régler">
      <span class="asc-m-tete" aria-hidden="true"><span class="tuile" style="--c:${PILIERS.forme.couleur}">${PILIERS.forme.icone}</span><span><small>Séances de sport</small><b>${ici}<span> cette semaine${obj ? ` · objectif ${obj}` : ''}</span></b></span></span>
      ${dessinBarres(vals, obj, 'color-mix(in srgb, ' + PILIERS.forme.couleur + ' 88%, #1a1814)', [[0, 'il y a 7 sem.'], [7, 'cette sem.']])}
      <span class="note" aria-hidden="true">Moyenne : ${String(moy).replace('.', ',')} par semaine · comptées depuis tes tâches et habitudes ${esc(ASC().catsForme.map(id => cat(id).nom).join(', '))}</span>
    </button>`;
  }
  function carteRevenus() {
    const auj = aujourdhui(), d = parse(auj);
    const mois = Array.from({ length: 6 }, (_, i) => new Date(d.getFullYear(), d.getMonth() - 5 + i, 1));
    const vals = mois.map(m => revenusEntre(dk(m), dk(new Date(m.getFullYear(), m.getMonth() + 1, 0))));
    const c = cimesDu(trimestreDe(auj)).find(x => x.mesure === 'revenus'), cibleMois = c ? c.cible / 3 : 0;
    const nomM = m => m.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
    const saisies = Object.keys(ASC().revenus).length;
    return `<button type="button" class="carte asc-mesure" data-action="mesures" data-focus="asc-mr" style="--c:${PILIERS.argent.couleur}"
        aria-label="Revenus : ${esc(montant(vals[5]))} en ${mois[5].toLocaleDateString('fr-FR', { month: 'long' })}${cibleMois ? `, objectif ${esc(montant(Math.round(cibleMois)))} par mois` : ''}. Régler">
      <span class="asc-m-tete" aria-hidden="true"><span class="tuile" style="--c:${PILIERS.argent.couleur}">${PILIERS.argent.icone}</span><span><small>Revenus</small><b>${esc(montant(vals[5]))}<span> en ${mois[5].toLocaleDateString('fr-FR', { month: 'long' })}${cibleMois ? ` · objectif ${esc(montant(Math.round(cibleMois)))}/mois` : ''}</span></b></span></span>
      ${dessinBarres(vals, cibleMois, 'color-mix(in srgb, ' + PILIERS.argent.couleur + ' 88%, #1a1814)', [[0, nomM(mois[0])], [5, nomM(mois[5])]])}
      <span class="note" aria-hidden="true">${saisies ? 'Entrés chaque semaine au point du dimanche' : 'Tu les entres au point de la semaine, le dimanche'}</span>
    </button>`;
  }

  // ---------- Feuille : vision, objectif du trimestre, point de la semaine, réglages des mesures ----------
  const AD2 = $('#asc'), AF = $('#form-asc');
  function enteteAsc(titre, valider) {
    return `<div class="f-haut"><button type="button" class="f-icone" data-as="fermer" aria-label="Fermer">${ICONE.croix}</button><h2 id="asc-titre">${titre}</h2>
      ${valider ? `<button type="submit" class="f-valider" aria-label="${valider}">${ICONE.coche}</button>` : '<span></span>'}</div>
      <p class="f-msg" role="status" aria-live="polite"></p>`;
  }
  const lireNombre = s => { const v = parseFloat(String(s).replace(/\s| | /g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };

  function ouvrirVision() {
    U.asc = { mode: 'vision' };
    const v = ASC().vision;
    const champ = (n, lib, aide, ic) => `<div><label class="etiquette" for="av-${n}">${lib}</label>
      <label class="asc-texte">${ic ? `<span aria-hidden="true">${ic}</span>` : ''}<textarea id="av-${n}" name="${n}" rows="3" maxlength="200" placeholder="${aide}">${esc(v[n])}</textarea></label></div>`;
    AF.innerHTML = `${enteteAsc('Ma vision à un an', 'Enregistrer')}
      <div class="f-corps">
        <p class="note">Écris au présent, comme si tu y étais déjà. C'est le cap : tes objectifs du trimestre en découlent.</p>
        ${champ('phrase', 'Dans un an, je suis…', 'Quelqu\'un de solide, libre, qui tient ses promesses…')}
        ${champ('forme', 'Ma forme', 'Je m\'entraîne 3 fois par semaine, je cours 10 km…', PILIERS.forme.icone)}
        ${champ('argent', 'Mon argent', 'Je gagne … par mois, j\'ai … de côté…', PILIERS.argent.icone)}
      </div>
      <div class="f-pied"><button type="submit" class="bouton">Enregistrer ma vision</button></div>`;
    AD2.showModal();
    focusDepart(() => AF.elements.namedItem('phrase'));
  }

  function ouvrirCime(c) {
    const auj = aujourdhui(), t = trimestreDe(auj), suiv = trimestreSuivant(t);
    const tri = c ? c.trimestre : (cimesDu(t).length >= MAX_CIMES || ecart(auj, t.fin) < 21 && cimesDu(t).length >= MAX_CIMES ? suiv.id : t.id);
    const libres = p => !cimesDu(trimestreParId(tri)).some(x => x.pilier === p && x !== c);
    U.asc = { mode: 'cime', c: c || null, pilier: c ? c.pilier : (libres('forme') ? 'forme' : 'argent'), trimestre: tri };
    AF.innerHTML = `${enteteAsc(c ? 'Objectif du trimestre' : 'Nouvel objectif du trimestre', c ? 'Enregistrer' : 'Créer')}
      <div class="f-corps">
        <div id="ac-resume"></div>
        <div><span class="etiquette" id="ac-pil">Pilier</span><div class="puces" role="group" aria-labelledby="ac-pil" id="ac-piliers"></div></div>
        <div id="ac-tri-zone"></div>
        <div><label class="etiquette" for="ac-cible" id="ac-cible-lib"></label>
          <label class="champ-nom asc-cible"><span aria-hidden="true" id="ac-ic"></span><input id="ac-cible" name="cible" inputmode="decimal" autocomplete="off" value="${c ? c.cible : ''}"><span class="unite" id="ac-unite" aria-hidden="true"></span></label>
          <div class="puces" id="ac-sugg" style="margin-top:8px"></div></div>
        <div><label class="etiquette" for="ac-titre">Nom <span class="sous">facultatif</span></label>
          <label class="champ-nom">${ICONE.crayon}<input id="ac-titre" name="titre" maxlength="80" autocomplete="off" value="${c && c.titre ? esc(c.titre) : ''}"></label></div>
        <p class="note" id="ac-regle"></p>
        <p class="erreur" id="ac-erreur" role="alert"></p>
        ${c ? `<button type="button" class="bouton danger" data-as="supprimer-cime">${ICONE.corbeille} Supprimer l'objectif</button>` : ''}
      </div>
      <div class="f-pied"><button type="submit" class="bouton">${c ? 'Enregistrer' : 'Créer l\'objectif'}</button></div>`;
    majCime();
    AD2.showModal();
    if (!c) focusDepart(() => AF.elements.namedItem('cible'));
  }
  function majCime() {
    const X = U.asc, p = PILIERS[X.pilier], t = trimestreParId(X.trimestre), auj = aujourdhui();
    $('#ac-piliers').innerHTML = Object.entries(PILIERS).map(([id, q]) => `<button type="button" class="puce" data-as-pilier="${id}" aria-pressed="${X.pilier === id}" data-focus="ap-${id}">${q.icone} ${q.nom}</button>`).join('');
    const tt = trimestreDe(auj), su = trimestreSuivant(tt);
    $('#ac-tri-zone').innerHTML = X.c ? `<p class="note">${cap(nomTrimestre(t))}, jusqu'au ${fmt(t.fin, { day: 'numeric', month: 'long' })}.</p>`
      : `<span class="etiquette" id="ac-tri">Trimestre</span><div class="puces" role="group" aria-labelledby="ac-tri">${[tt, su].map(q => `<button type="button" class="puce" data-as-tri="${q.id}" aria-pressed="${X.trimestre === q.id}"${q === tt && cimesDu(tt).length >= MAX_CIMES ? ' disabled' : ''}>${q === tt ? 'Ce trimestre' : cap(nomTrimestre(q))}</button>`).join('')}</div>`;
    $('#ac-cible-lib').textContent = p.mesure === 'revenus' ? `Revenus visés sur le trimestre (en ${ASC().devise})` : 'Séances visées sur le trimestre';
    $('#ac-ic').textContent = p.icone;
    $('#ac-unite').textContent = p.mesure === 'revenus' ? ASC().devise : 'séances';
    const debut = auj > t.debut ? auj : t.debut, semaines = Math.max(1, Math.round((ecart(debut, t.fin) + 1) / 7));
    const dejaFait = auj > t.debut ? mesureEntre(p.mesure, t.debut, auj) : 0;
    const sugg = p.mesure === 'seances' ? [...new Set([objectifSeances() || 2, 3, 4].map(n => dejaFait + n * semaines))].sort((a, b) => a - b)
      : (() => { const d = parse(auj), m3 = [1, 2, 3].map(i => revenusEntre(dk(new Date(d.getFullYear(), d.getMonth() - i, 1)), dk(new Date(d.getFullYear(), d.getMonth() - i + 1, 0)))), moy = m3.reduce((a, b) => a + b, 0) / 3;
        return moy > 0 ? [1, 1.1, 1.25].map(f => Math.round(moy * 3 * f / 100) * 100) : []; })();
    $('#ac-sugg').innerHTML = sugg.map(n => `<button type="button" class="puce" data-as-sugg="${n}">${p.mesure === 'revenus' ? esc(montant(n)) : n}</button>`).join('');
    const ttl = AF.elements.namedItem('titre');
    ttl.placeholder = p.mesure === 'revenus' ? 'Gagner plus, viser…' : 'Retrouver la forme, 3 séances par semaine…';
    const v = lireNombre(AF.elements.namedItem('cible').value);
    $('#ac-regle').textContent = p.mesure === 'revenus'
      ? `${v ? `Soit ${montant(Math.round(v / 3))} par mois. ` : ''}Tu entres tes revenus chaque dimanche, au point de la semaine.`
      : `${v ? `Soit environ ${String(Math.round(v / 13 * 10) / 10).replace('.', ',')} par semaine. ` : ''}Chaque tâche ou habitude faite en ${ASC().catsForme.map(id => cat(id).nom).join(', ')} compte, depuis le ${fmt(t.debut, { day: 'numeric', month: 'long' })}.`;
    if (X.c) { const r = rythme(X.c); $('#ac-resume').innerHTML = `<div class="carte pad asc-resume"><b>${Math.round(r.p.pc * 100)} %</b><span>${esc(enUnite(X.c.mesure, r.p.v))} sur ${esc(enUnite(X.c.mesure, X.c.cible))}<br><span class="asc-etat ${r.cls}">${esc(r.mot)}</span></span></div>`; }
  }

  function ouvrirPoint(l) {
    U.asc = { mode: 'point', l };
    const A = ASC(), obj = objectifSeances(), n = seancesEntre(l, decaler(l, 6)), deja = A.revenus[l];
    AF.innerHTML = `${enteteAsc('Le point de la semaine', 'Valider')}
      <div class="f-corps">
        <p class="note">${cap(texteSemaineCourt(l))} : une minute pour voir où tu en es.</p>
        <div class="carte pad asc-pt-bloc" style="--c:${PILIERS.forme.couleur}"><span class="tuile" style="--c:${PILIERS.forme.couleur}" aria-hidden="true">${PILIERS.forme.icone}</span>
          <div><small>Forme</small><b>${pluriel(n, 'séance')}</b><span class="note">${obj ? (n >= obj ? `Objectif de ${obj} tenu ✓` : `Objectif : ${obj}. ${n ? 'On repart plus fort.' : 'Une semaine blanche arrive : la suivante compte.'}`) : 'Comptées depuis tes tâches et habitudes.'}</span></div></div>
        <div class="carte pad asc-pt-bloc" style="--c:${PILIERS.argent.couleur}"><span class="tuile" style="--c:${PILIERS.argent.couleur}" aria-hidden="true">${PILIERS.argent.icone}</span>
          <div style="flex:1;min-width:0"><label for="ap-rev"><small>Argent</small><b>Revenus encaissés cette semaine</b></label>
            <label class="champ-nom asc-cible"><input id="ap-rev" name="revenus" inputmode="decimal" autocomplete="off" placeholder="0" value="${deja != null ? String(deja).replace('.', ',') : ''}"><span class="unite" aria-hidden="true">${A.devise}</span></label>
            <span class="note">Rien cette semaine ? Mets 0 : la courbe reste juste.</span></div></div>
        <p class="erreur" id="ap-erreur" role="alert"></p>
      </div>
      <div class="f-pied"><button type="submit" class="bouton">Valider le point</button></div>`;
    AD2.showModal();
    focusDepart(() => AF.elements.namedItem('revenus'));
  }

  function ouvrirMesures() {
    U.asc = { mode: 'mesures', devise: ASC().devise };
    const A = ASC(), l0 = lundiDe(aujourdhui());
    const semaines = Array.from({ length: 12 }, (_, i) => decaler(l0, -7 * i));
    AF.innerHTML = `${enteteAsc('Mes mesures', 'Enregistrer')}
      <div class="f-corps">
        <div><span class="etiquette" id="am-s">${PILIERS.forme.icone} Ce qui compte comme séance</span>
          <div class="groupe" role="group" aria-labelledby="am-s">${S.categories.filter(c => c.active || A.catsForme.includes(c.id)).map(c => `<label class="rang"><span><span class="tuile petite" style="--c:${c.couleur}" aria-hidden="true">${c.icone}</span><span>${esc(c.nom)}</span></span>
            <span class="interrupteur"><input type="checkbox" name="forme" value="${c.id}"${A.catsForme.includes(c.id) ? ' checked' : ''}><i aria-hidden="true"></i></span></label>`).join('')}</div>
          <p class="note">Une tâche ou une habitude faite dans ces catégories = une séance.</p></div>
        <div><span class="etiquette" id="am-d">${PILIERS.argent.icone} Devise</span><div class="puces" role="group" aria-labelledby="am-d" id="am-devises"></div></div>
        <div><span class="etiquette" id="am-r">Revenus par semaine</span>
          <div class="groupe" role="group" aria-labelledby="am-r">${semaines.map(l => `<label class="rang"><span>Semaine ${texteSemaineCourt(l)}</span>
            <span class="asc-mini"><input name="rev-${l}" inputmode="decimal" autocomplete="off" placeholder="—" value="${A.revenus[l] != null ? String(A.revenus[l]).replace('.', ',') : ''}" aria-label="Revenus de la semaine ${texteSemaineCourt(l)}"><span class="unite" aria-hidden="true">${A.devise}</span></span></label>`).join('')}</div>
          <p class="note">Laisse vide une semaine que tu n'as pas notée.</p></div>
        <p class="erreur" id="am-erreur" role="alert"></p>
      </div>
      <div class="f-pied"><button type="submit" class="bouton">Enregistrer</button></div>`;
    majDevises();
    AD2.showModal();
  }
  function majDevises() { $('#am-devises').innerHTML = DEVISES.map(d => `<button type="button" class="puce" data-as-devise="${d}" aria-pressed="${U.asc.devise === d}">${d}</button>`).join(''); }

  AF.addEventListener('input', e => { if (U.asc && U.asc.mode === 'cime' && e.target.name === 'cible') majCime(); });
  AD2.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b || !U.asc) return;
    const d = b.dataset;
    if (d.as === 'fermer') { AD2.close(); return; }
    if (d.asPilier) { U.asc.pilier = d.asPilier; majCime(); AD2.querySelector(`[data-as-pilier="${d.asPilier}"]`).focus(); return; }
    if (d.asTri) { U.asc.trimestre = d.asTri; majCime(); return; }
    if (d.asSugg) { AF.elements.namedItem('cible').value = d.asSugg; majCime(); return; }
    if (d.asDevise) { U.asc.devise = d.asDevise; majDevises(); AD2.querySelectorAll('.unite').forEach(u => { u.textContent = d.asDevise; }); AD2.querySelector(`[data-as-devise="${d.asDevise}"]`).focus(); return; }
    if (d.as === 'supprimer-cime') {
      const c = U.asc.c;
      if (!(await demander('Supprimer cet objectif ?', `« ${titreCime(c)} » disparaît, et l'altitude qu'il apportait avec lui.`, [{ texte: 'Supprimer', valeur: true, danger: true }, { texte: 'Annuler', valeur: false, clair: true }]))) return;
      ASC().cimes = ASC().cimes.filter(x => x !== c);
      sauver(); AD2.close(); render(); dire('Objectif supprimé.');
    }
  });
  AF.addEventListener('submit', e => {
    e.preventDefault();
    const X = U.asc, A = ASC();
    if (!X) return;
    if (X.mode === 'vision') {
      ['phrase', 'forme', 'argent'].forEach(n => { A.vision[n] = AF.elements.namedItem(n).value.trim().slice(0, 200); });
      sauver(); AD2.close(); render('asc-vis'); dire('Vision enregistrée. C\'est ton cap.');
      return;
    }
    if (X.mode === 'cime') {
      const v = lireNombre(AF.elements.namedItem('cible').value);
      if (!v || v <= 0) { $('#ac-erreur').textContent = X.pilier === 'argent' ? 'Entre le montant visé sur le trimestre.' : 'Entre le nombre de séances visé.'; AF.elements.namedItem('cible').focus(); return; }
      const titre = AF.elements.namedItem('titre').value.trim().slice(0, 80);
      const champs = { pilier: X.pilier, mesure: PILIERS[X.pilier].mesure, cible: Math.round(v), titre };
      if (X.c) Object.assign(X.c, champs);
      else {
        if (cimesDu(trimestreParId(X.trimestre)).length >= MAX_CIMES) { $('#ac-erreur').textContent = `Trois objectifs au plus par trimestre.`; return; }
        A.cimes.push(Object.assign({ id: uid(), trimestre: X.trimestre, creeLe: Date.now() }, champs));
      }
      sauver(); AD2.close(); render();
      dire(X.c ? 'Objectif enregistré.' : `Objectif posé : « ${titreCime(Object.assign({}, champs))} ». En route.`);
      return;
    }
    if (X.mode === 'point') {
      const brut = AF.elements.namedItem('revenus').value.trim(), v = brut === '' ? null : lireNombre(brut);
      if (v == null || v < 0) { $('#ap-erreur').textContent = 'Entre tes revenus de la semaine, même 0.'; AF.elements.namedItem('revenus').focus(); return; }
      const avant = altitude(decaler(X.l, -1));
      A.revenus[X.l] = Math.round(v * 100) / 100;
      A.faits[X.l] = Date.now();
      sauver(); AD2.close(); render();
      const alt = altitude(aujourdhui() < decaler(X.l, 6) ? aujourdhui() : decaler(X.l, 6)), gain = alt - avant;
      dire(`Point fait. Altitude : ${nombre(alt)} m${gain > 0 ? ` (+${nombre(gain)} m cette semaine)` : ''}.`);
      return;
    }
    if (X.mode === 'mesures') {
      const forme = [...AF.querySelectorAll('input[name="forme"]:checked')].map(x => x.value);
      if (!forme.length) { $('#am-erreur').textContent = 'Choisis au moins une catégorie qui compte comme séance.'; AF.querySelector('input[name="forme"]').focus(); return; }
      const rev = {};
      for (const ch of AF.querySelectorAll('input[name^="rev-"]')) {
        const s = ch.value.trim(); if (s === '') continue;
        const v = lireNombre(s);
        if (v == null || v < 0) { $('#am-erreur').textContent = 'Un montant n\'est pas un nombre.'; ch.focus(); return; }
        rev[ch.name.slice(4)] = Math.round(v * 100) / 100;
      }
      const l0 = decaler(lundiDe(aujourdhui()), -77);
      Object.keys(A.revenus).forEach(l => { if (l >= l0) delete A.revenus[l]; });
      Object.assign(A.revenus, rev);
      A.catsForme = forme; A.devise = X.devise;
      sauver(); AD2.close(); render(); dire('Mesures enregistrées.');
    }
  });
  // Clics de l'écran Ascension
  function clicAscension(d) {
    if (d.ouvrirCime) { const c = ASC().cimes.find(x => x.id === d.ouvrirCime); if (c) ouvrirCime(c); return true; }
    const a = d.action;
    if (a === 'vision') { ouvrirVision(); return true; }
    if (a === 'nouvelle-cime') { ouvrirCime(null); return true; }
    if (a === 'mesures') { ouvrirMesures(); return true; }
    if (a === 'point-semaine') { const l = pointAttendu() || (indexJour(aujourdhui()) === 6 ? lundiDe(aujourdhui()) : decaler(lundiDe(aujourdhui()), -7)); ouvrirPoint(l); return true; }
    return false;
  }
