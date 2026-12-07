  // ---------- Questions (remplacent confirm) ----------
  function demander(titreQ, texte, options) {
    return new Promise(resoudre => {
      const d = $('#question');
      $('#q-titre').textContent = titreQ;
      $('#q-texte').textContent = texte;
      $('#q-choix').innerHTML = options.map((o, i) => `<button type="button" class="bouton${o.clair ? ' secondaire' : ''}${o.danger ? ' danger' : ''}" data-q="${i}">${esc(o.texte)}</button>`).join('');
      let rendu = null;
      const fin = () => { d.removeEventListener('close', fin); resoudre(rendu); };
      d.addEventListener('close', fin);
      $('#q-choix').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; rendu = options[+b.dataset.q].valeur; d.close(); };
      d.showModal();
    });
  }
  const demanderPortee = action => demander('Élément répété', `${action} seulement cette fois, ou celle-ci et toutes les suivantes ?`, [
    { texte: 'Cette fois seulement', valeur: 'une' },
    { texte: 'Celle-ci et les suivantes', valeur: 'suivantes' },
    { texte: 'Annuler', valeur: null, clair: true }
  ]);
  // Message dans la feuille ouverte la plus haute (un message bref serait caché dessous)
  let minuteurToast;
  function dire(msg) {
    const ouvertes = [...document.querySelectorAll('dialog[open]')];
    const haut = ouvertes[ouvertes.length - 1];
    const barre = haut && haut.querySelector('.f-msg');
    if (barre) { barre.textContent = msg; return; }
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('avec-action');
    t.classList.add('visible');
    clearTimeout(minuteurToast);
    minuteurToast = setTimeout(() => t.classList.remove('visible'), 2800);
  }
  function feliciter() {
    if (U.objectifAtteint) { const ob = U.objectifAtteint; U.objectifAtteint = null; setTimeout(() => dire(`🎯 Objectif atteint : « ${ob.titre} » ! Bonus +${cat(ob.cat).points * CONFIG.points.bonusObjectif} pts.`), 900); }
    U.palierAtteint = null; setTimeout(feterNiveau, 1200);
  }
  // Ferme la feuille au toucher de « data-fermer »
  document.addEventListener('click', e => { const b = e.target.closest('[data-fermer]'); if (b) { const d = b.closest('dialog'); if (d) d.close(); } });
  // Toucher le fond sombre, au-dessus d'une feuille, la ferme (comme sur iPhone)
  document.addEventListener('click', e => {
    const d = e.target;
    if (!(d instanceof HTMLDialogElement) || !d.open || !d.classList.contains('feuille')) return;
    const r = d.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close();
  });
  // Mesures de la dernière feuille ouverte (affichées dans Profil, pour un iPhone qu'on n'a pas sous la main)
  let derniereFeuille = '';
  const ouvrirModale = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    ouvrirModale.call(this);
    if (this.id === 'profil') return;
    setTimeout(() => {
      if (!this.open) return;
      const m = x => { const b = x.getBoundingClientRect(); return `${Math.round(b.top)}→${Math.round(b.bottom)}`; };
      const corps = this.querySelector('.f-corps'), pied = this.querySelector('.f-pied');
      derniereFeuille = `Feuille ${this.id} ${m(this)}` + (corps ? ` · corps ${m(corps)}` : '') + (pied ? ` · pied ${m(pied)}` : '');
    }, 700);
  };

  // ---------- Feuille d'une tâche (maquette « Nouvelle tâche ») ----------
  const TD = $('#tache'), TF = $('#form-tache');
  const champT = n => TF.elements.namedItem(n);
  function ouvrirTache(o, modele) {
    const el = o ? o.el : null;
    const m = el ? { type: el.type, titre: el.titre, date: el.finLe ? el.date : o.k, finLe: el.finLe || '', moment: el.moment || null, debut: el.debut, fin: el.fin, rep: el.rep, cat: el.cat, objectif: el.objectif || '' }
      : Object.assign({ type: 'tache', titre: '', date: U.date, debut: 9 * 60, fin: 10 * 60, rep: null, cat: (catsActives()[0] || S.categories[0]).id, objectif: '' }, modele);
    // Une nouvelle tâche sans heure imposée se planifie par moment : ce matin, cet après-midi, ce soir
    const auto = !el && m.type === 'tache' && !(modele && (modele.debut != null || modele.flou));
    if (auto) { const d0 = m.date === aujourdhui() ? prochaineHeure() : 9 * 60; m.debut = d0; m.fin = Math.min(d0 + CONFIG.duree, 1440); m.flou = true; m.moment = m.date === aujourdhui() ? momentDe(minNow()) : 'matin'; }
    U.edition = { o: o || null, depart: m, duree: m.fin - m.debut, cat: cat(m.cat).id, flou: !!(el ? el.flou : m.flou), moment: m.moment || null, nj: m.finLe ? ecart(m.date, m.finLe) + 1 : 1 };
    const objs = S.objectifs.filter(x => !x.atteintLe || x.id === m.objectif);
    TF.innerHTML = `
      <div class="f-haut"><button type="button" class="f-icone" data-t="annuler" aria-label="Fermer">${ICONE.croix}</button><h2 id="t-titre"></h2>
        <button type="submit" class="f-valider" aria-label="${o ? 'Enregistrer' : 'Créer'}">${ICONE.coche}</button></div>
      <p class="f-msg" role="status" aria-live="polite"></p>
      <div class="f-corps">
        ${o ? '' : '<div class="t-apercu" id="t-apercu" aria-hidden="true" hidden></div>'}
        <div class="segments types" role="radiogroup" aria-label="Type">
          ${[['tache', 'Tâche'], ['evenement', 'Événement'], ['libre', 'Pour moi'], ['sansecran', 'Sans écran']].map(([v, n]) => `<label><input type="radio" name="type" value="${v}"${m.type === v ? ' checked' : ''}>${n}</label>`).join('')}
        </div>
        <div class="t-nom">${o ? '' : '<span class="etiquette nl-aide" aria-hidden="true">Écris comme tu parles</span>'}
          <label class="champ-nom">${ICONE.crayon}<span class="masque">${o ? 'Nom' : 'Nom, et si tu veux le jour, l\'heure ou la durée'}</span><input name="titre" maxlength="80" autocomplete="off" value="${esc(m.titre)}"></label>
          ${o ? '' : '<div class="t-compris" id="t-compris" role="status" hidden></div>'}</div>
        <div id="t-cat-zone"><span class="etiquette" id="t-cat-lib">Catégorie</span>
          <div class="puces" role="group" aria-labelledby="t-cat-lib" id="t-cats"></div></div>
        <div><span class="etiquette" id="t-quand">Quand</span>
          <div class="puces" role="group" aria-labelledby="t-quand" id="t-jours"></div>
          <div class="groupe t-date"><label class="rang"><span><span class="ic">${ICONE.calendrier}</span>Date</span><input type="date" name="date" value="${m.date}" required></label></div></div>
        <div><div id="t-moment-zone"><span class="etiquette" id="t-moment">Moment</span>
          <div class="puces" role="group" aria-labelledby="t-moment" id="t-moments"></div></div>
          <span class="etiquette" id="t-heure">Heure</span>
          <div class="puces" role="group" aria-labelledby="t-heure" id="t-heures"></div>
          <div class="groupe" style="margin-top:8px"><div class="horaires"><label>Début<input type="time" name="debut" step="900" value="${hhmm(m.debut)}" required></label><label>Fin<input type="time" name="fin" step="900" value="${finTexte(m.fin) === '24:00' ? '00:00' : hhmm(m.fin)}" required></label></div></div></div>
        <div id="t-duree-zone"><span class="etiquette" id="t-duree">Durée</span>
          <div class="puces" role="group" aria-labelledby="t-duree" id="t-durees"></div></div>
        <div id="t-fin-zone" hidden><span class="etiquette" id="t-nj">Combien de jours</span>
          <div class="puces" role="group" aria-labelledby="t-nj" id="t-njours"></div>
          <div class="groupe" style="margin-top:8px"><label class="rang"><span><span class="ic">${ICONE.calendrier}</span>Dernier jour</span><input type="date" name="finle" value="${m.finLe || ''}"></label></div></div>
        <p class="t-resume" id="t-resume"></p>
        <details class="t-plus"${m.rep || m.objectif ? ' open' : ''}><summary>Plus d'options<small>répéter, objectif lié</small></summary>
        <div class="groupe">
          <label class="rang"><span><span class="ic">${ICONE.repeter}</span>Répéter</span><span class="interrupteur"><input type="checkbox" role="switch" name="repeter"${m.rep ? ' checked' : ''}><i></i></span></label>
          <label class="rang" id="t-freq"><span>Fréquence</span><select name="freq">${Object.keys(REPET).map(f => `<option value="${f}"${(m.rep ? m.rep.freq : 'semaine') === f ? ' selected' : ''}>${REPET[f]}</option>`).join('')}</select></label>
          <label class="rang" id="t-jusqua"><span>Jusqu'au <span class="sous">facultatif</span></span><input type="date" name="jusqua" value="${m.rep && m.rep.jusqua ? m.rep.jusqua : ''}"></label>
          <label class="rang" id="t-obj"><span><span class="ic">${ICONE.cible}</span>Objectif lié</span><select name="objectif"><option value="">Aucun</option>${objs.map(x => `<option value="${x.id}"${x.id === m.objectif ? ' selected' : ''}>${esc(x.titre)}</option>`).join('')}</select></label>
        </div></details>
        <p class="note" id="t-regle"></p>
        <p class="erreur" id="t-erreur" role="alert"></p>
        ${o ? `<div class="boutons">${el.type === 'tache' ? `<button type="button" class="bouton secondaire" data-t="minuteur">${ICONE.chrono} Lancer le minuteur</button>` : ''}
          <button type="button" class="bouton danger" data-t="supprimer">${ICONE.corbeille} Supprimer</button></div>` : ''}
      </div>
      <div class="f-pied"><button type="submit" class="bouton" id="t-ok"></button></div>`;
    majTache();
    TD.showModal();
    if (!o) focusDepart(() => champT('titre'));
  }
  function majTache() {
    const type = (TF.querySelector('input[name="type"]:checked') || {}).value || 'tache';
    const nouveau = !(U.edition && U.edition.o);
    const c = cat(U.edition.cat);
    $('#t-titre').textContent = nouveau ? { tache: 'Nouvelle tâche', evenement: 'Nouvel événement', libre: 'Temps pour moi', sansecran: 'Sans écran' }[type] : { tache: 'Tâche', evenement: 'Événement', libre: 'Temps pour moi', sansecran: 'Sans écran' }[type];
    $('#t-ok').textContent = nouveau ? { tache: 'Créer la tâche', evenement: 'Ajouter l\'événement', libre: 'Protéger ce moment', sansecran: 'Prévoir ce moment' }[type] : 'Enregistrer';
    champT('titre').placeholder = type === 'tache' ? (nouveau ? 'Muscu demain soir 1h15…' : 'Nom de la tâche…') : type === 'evenement' ? 'Rendez-vous, cours, dîner…' : JOMO[type].nom;
    $('#t-cat-zone').hidden = type !== 'tache';
    $('#t-obj').hidden = type !== 'tache' || !S.objectifs.length;
    // Puces : catégories, jours, heures, durées (redessinées seulement si elles changent, pour ne pas perdre un toucher en cours)
    const poser = (zone, html) => { const z = $(zone); if (z.dataset.h !== html) { z.dataset.h = html; z.innerHTML = html; } };
    const puce = (attr, val, texte, actif, label) => `<button type="button" class="puce" ${attr}="${val}" aria-pressed="${actif}"${label ? ` aria-label="${label}"` : ''}>${texte}</button>`;
    const cats = catsActives().slice(); if (!cats.some(x => x.id === c.id)) cats.unshift(c);
    poser('#t-cats', cats.map(x => puce('data-t-cat', esc(x.id), `<span aria-hidden="true">${x.icone}</span> ${esc(x.nom)}`, x.id === c.id)).join('')
      + `<button type="button" class="puce" data-t="cat" id="t-cat" aria-label="Toutes les catégories">⋯</button>`);
    const auj = aujourdhui(), date = champT('date').value, deb = versMin(champT('debut').value), du = U.edition.duree > 0 ? U.edition.duree : 60;
    poser('#t-jours', [0, 1, 2, 3, 4, 5, 6].map(i => { const k = decaler(auj, i); return puce('data-t-jour', k, i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : cap(fmt(k, { weekday: 'short', day: 'numeric' })).replace('.', ''), k === date, i > 1 ? jourLong(k) : ''); }).join(''));
    const sans = U.edition.o ? U.edition.o.cle : null;
    const libre = /^\d{4}-\d{2}-\d{2}$/.test(date) ? creneauLibre(date, du, sans, date === auj ? Math.ceil((minNow() + 5) / CONFIG.pas) * CONFIG.pas : 8 * 60) : null;
    const heures = [9 * 60, 12 * 60, 14 * 60, 18 * 60, 20 * 60].filter(h => !libre || h !== libre.debut);
    const journee = U.edition.flou && !U.edition.moment && type === 'evenement';          // événement « toute la journée », sur un ou plusieurs jours
    const flou = (U.edition.flou && type === 'tache') || journee;
    const mom = type === 'tache' && U.edition.flou ? U.edition.moment : null;
    $('#t-moment-zone').hidden = type !== 'tache';
    $('#t-heure').textContent = type === 'tache' ? 'Ou une heure précise' : 'Heure';
    poser('#t-moments', type !== 'tache' ? '' : Object.keys(CONFIG.moments).map(id => puce('data-t-moment', id, `<span aria-hidden="true">${CONFIG.moments[id].icone}</span> ${CONFIG.moments[id].nom}`, mom === id)).join('')
      + puce('data-t-flou', '1', 'Sans heure', flou && !mom && type === 'tache', 'Sans heure : dans la journée'));
    TF.classList.toggle('sans-heure', flou);
    const nj = journee ? U.edition.nj : 1;                           // le nombre de jours tient quand on change le premier jour
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) champT('finle').value = U.edition.nj > 1 ? decaler(date, U.edition.nj - 1) : '';
    $('#t-duree-zone').hidden = journee; $('#t-fin-zone').hidden = !journee;
    TF.querySelector('.t-plus').hidden = journee && nj > 1;
    poser('#t-njours', [1, 2, 3, 4, 7].map(x => puce('data-t-nj', x, x === 7 ? '1 semaine' : pluriel(x, 'jour'), nj === x)).join(''));
    poser('#t-heures', (type === 'evenement' ? puce('data-t-flou', '1', 'Toute la journée', journee) : '') + (libre ? puce('data-t-heure', libre.debut, `Libre · ${hhmm(libre.debut)}`, !flou && deb === libre.debut, `Prochain créneau libre : ${hhmm(libre.debut)}`) : '') + heures.map(h => puce('data-t-heure', h, hhmm(h), !flou && deb === h)).join(''));
    poser('#t-durees', [15, 30, 60, 90, 120].map(x => puce('data-t-duree', x, duree(x), du === x)).join(''));
    const fin = versMin(champT('fin').value);
    $('#t-resume').textContent = /^\d{4}-\d{2}-\d{2}$/.test(date) && deb != null && fin != null ? (journee ? (nj > 1 ? `Du ${fmt(date, { weekday: 'short', day: 'numeric', month: 'short' })} au ${fmt(champT('finle').value, { weekday: 'short', day: 'numeric', month: 'short' })} · ${nj} jours` : `${cap(quandJour(date))} · toute la journée`) : flou ? `${cap(quandJour(date))} · ${mom ? CONFIG.moments[mom].nom.toLowerCase() : 'dans la journée'} · ${duree(du)}` : `${cap(quandJour(date))} · ${hhmm(deb)} – ${finTexte(fin === 0 ? 1440 : fin)} · ${duree(du)}`) : '';
    const rep = champT('repeter').checked;
    $('#t-freq').hidden = $('#t-jusqua').hidden = !rep;
    const aTemps = /^\d{4}-\d{2}-\d{2}$/.test(date) && (U.edition.o ? U.edition.o.el.creeLe || 0 : Date.now()) < parse(date).getTime();
    $('#t-resume').textContent += $('#t-resume').textContent && type !== 'evenement' ? (type === 'tache' && !aTemps ? ' · 0 pt' : ` · +${type === 'tache' ? c.points : CONFIG.points[type]} pts`) : '';
    $('#t-regle').textContent = {
      evenement: journee ? 'Un événement sur la journée ne se coche pas et ne rapporte pas de points. Il s\'affiche en haut de chaque jour concerné, sans compter dans ta charge ni bloquer tes créneaux.' : 'Un événement ne se coche pas et ne rapporte pas de points. Il occupe ton temps : il compte dans la charge du jour, et tu reçois un rappel avant.',
      tache: (aTemps ? `Rapporte les points de « ${c.nom} » une fois faite, peu importe l'heure. Compte dans l'objectif de la semaine.` : `Pas de points cette fois : une tâche rapporte si elle est prévue avant le jour même. Elle compte quand même dans l'objectif de la semaine.`) + sertA(c.id, date),
      libre: `JOMO : +${CONFIG.points.libre} pts si aucune tâche ne vient empiéter sur ce créneau jusqu'au bout (${CONFIG.points.libreMin} min au moins, ${CONFIG.points.libresParJour} par jour).`,
      sansecran: `JOMO : à la fin, ASCEND te demande si tu l'as tenu. +${CONFIG.points.sansecran} pts si oui.`
    }[type];
    apercuEtape();
  }
  TF.addEventListener('input', e => {
    // Changer le début garde la durée ; changer la fin règle la durée
    const n = e.target.name;
    if (n === 'finle') { const a = champT('date').value, f = champT('finle').value; U.edition.nj = a && f && f >= a ? Math.min(ecart(a, f) + 1, 366) : 1; }
    if (n === 'debut' || n === 'fin') {
      U.edition.flou = false; U.edition.moment = null;          // écrire une heure, c'est choisir une heure précise
      const d = versMin(champT('debut').value), f0 = versMin(champT('fin').value);
      if (n === 'debut' && d != null && U.edition.duree > 0) champT('fin').value = hhmm(Math.min(d + U.edition.duree, 1440) % 1440);
      else if (n === 'fin' && d != null && f0 != null) { const f = f0 === 0 ? 1440 : f0; if (f > d) U.edition.duree = f - d; }
    }
    majTache();
  });
  TF.addEventListener('change', majTache);
  function lireTache() {
    const type = (TF.querySelector('input[name="type"]:checked') || {}).value || 'tache';
    const brut = champT('titre').value.trim(), nl = !U.edition.o && U.edition.nl && U.edition.nl.brut === brut && U.edition.nl.morceaux.length ? U.edition.nl : null;
    const titre = (nl ? nl.titre : brut) || (type === 'tache' || type === 'evenement' ? '' : JOMO[type].nom);   // « Muscu demain soir 1h15 » s'appelle « Muscu »
    if (!titre) return { erreur: type === 'evenement' ? 'Donne un nom à l\'événement.' : 'Donne un nom à la tâche.', champ: champT('titre') };
    if (!champT('date').value) return { erreur: 'Choisis une date.', champ: champT('date') };
    const journee = U.edition.flou && !U.edition.moment && type === 'evenement';
    const flou = (U.edition.flou && type === 'tache') || journee;
    const moment = type === 'tache' && flou ? U.edition.moment : null;
    let finLe = null;
    if (journee) {
      const f = champT('finle').value;
      if (f && f < champT('date').value) return { erreur: 'Le dernier jour doit venir après le premier.', champ: champT('finle') };
      if (f && ecart(champT('date').value, f) > 365) return { erreur: 'Un événement dure un an au plus.', champ: champT('finle') };
      if (f && f > champT('date').value) finLe = f;
    }
    const debut = moment ? CONFIG.moments[moment].a : flou ? 0 : versMin(champT('debut').value);
    let fin = journee ? 0 : flou ? debut + Math.min(Math.max(U.edition.duree > 0 ? U.edition.duree : 60, 15), 240) : versMin(champT('fin').value);
    if (debut == null || fin == null) return { erreur: 'Indique le début et la fin : chaque tâche a sa plage horaire.', champ: champT('debut') };
    if (fin === 0 && debut > 0) fin = 1440;
    if (fin <= debut && !journee) return { erreur: 'La fin doit être après le début.', champ: champT('fin') };
    const rep = finLe ? null : champT('repeter').checked ? { freq: champT('freq').value, jusqua: champT('jusqua').value || null } : null;
    if (rep && rep.jusqua && rep.jusqua < champT('date').value) return { erreur: "« Jusqu'au » doit venir après la date.", champ: champT('jusqua') };
    return { champs: { type, titre, date: champT('date').value, debut, fin, flou, moment, finLe, rep, cat: type === 'tache' ? U.edition.cat : (U.edition.depart.cat || S.categories[0].id), objectif: type === 'tache' ? (champT('objectif').value || null) : null } };
  }
  const memeRep = (a, b) => (!a && !b) || (a && b && a.freq === b.freq && (a.jusqua || null) === (b.jusqua || null));
  // Minutes de tâches d'un jour si on y ajoute (ou déplace) une plage
  function minutesAvec(k, sans, d, f, flou) {
    const tous = duJour(k).filter(o => (o.el.type === 'tache' || o.el.type === 'evenement') && o.cle !== sans);
    const iv = tous.filter(o => !o.el.flou).map(o => [o.el.debut, o.el.fin]).concat(flou ? [] : [[d, f]]).sort((a, b) => a[0] - b[0]);
    let total = tous.filter(o => o.el.flou).reduce((t, o) => t + o.el.fin - o.el.debut, 0) + (flou ? f - d : 0), a = -1, b = -1;
    iv.forEach(([x, y]) => { if (x > b) { total += Math.max(0, b - a); a = x; b = y; } else b = Math.max(b, y); });
    return total + Math.max(0, b - a);
  }
  // JOMO : au-dessus du plafond, on demande avant d'ajouter
  async function accepterPlafond(k, sans, d, f, flou) {
    const pl = S.reglages.plafond, avant = minutesPrevues(k, sans), apres = minutesAvec(k, sans, d, f, flou);
    if (apres <= pl || apres <= avant) return true;
    return demander('Journée chargée', `Avec cette tâche, ${quandJour(k)} compte ${duree(apres)} de tâches pour un plafond de ${duree(pl)}. Choisir, c'est aussi renoncer : tu la gardes ?`,
      [{ texte: 'Garder quand même', valeur: true }, { texte: 'Revoir', valeur: false, clair: true }]);
  }
  TF.addEventListener('submit', async e => {
    e.preventDefault();
    const r = lireTache();
    if (r.erreur) { $('#t-erreur').textContent = r.erreur; r.champ.focus(); return; }
    const o = U.edition.o, ch = r.champs;
    if (ch.type === 'tache' && !(await accepterPlafond(ch.date, o ? o.cle : null, ch.debut, ch.fin, ch.flou))) return;
    let cle, message = null;
    if (!o) {
      const el = Object.assign({ id: uid(), exceptions: {}, faits: {}, creeLe: Date.now() }, ch);
      S.elements.push(el);
      cle = el.id + '|' + el.date;
      const n = trouver(cle);
      message = el.type === 'evenement' ? 'Événement ajouté.' : n && !prevue(n) ? (el.type === 'tache' ? 'Tâche ajoutée. Ajoutée le jour même : pas de points cette fois.' : 'Ajouté. Déjà commencé : pas de points cette fois.')
        : { tache: 'Tâche ajoutée.', libre: 'Temps pour moi protégé. 🌿', sansecran: 'Moment sans écran prévu. 📵' }[el.type];
    } else {
      let portee = 'une';
      if (o.el.rep) {
        if (!memeRep(o.el.rep, ch.rep)) portee = 'suivantes';
        else {
          const dep = U.edition.depart;
          const change = ['type', 'titre', 'date', 'debut', 'fin', 'cat', 'objectif'].some(c => (dep[c] || null) !== (ch[c] || null));
          if (!change) { TD.close(); return; }
          portee = await demanderPortee('Modifier');
          if (!portee) return;
        }
      }
      const champs = Object.assign({}, ch);
      if (portee === 'une' && o.el.rep) delete champs.rep;
      cle = appliquer(o, champs, portee);
      avertirLibre(cle);
    }
    sauver();
    TD.close();
    U.brouillon = null; U.selection = null;
    const k = cle.slice(cle.lastIndexOf('|') + 1);
    if (U.onglet === 'calendrier') U.date = k;
    U.repere = cle;
    render('o' + cle);
    if (message) dire(message);
    feliciter();
  });
  // Une tâche posée sur un temps pour moi : on prévient
  function avertirLibre(cle) {
    const o = trouver(cle);
    if (!o || o.el.type !== 'tache' || finOcc(o) <= Date.now()) return false;
    const l = duJour(o.k).find(x => x.el.type === 'libre' && x.el.debut < o.el.fin && x.el.fin > o.el.debut && !S.payes[x.cle]);
    if (!l) return false;
    setTimeout(() => dire(`Attention : ça empiète sur « ${l.el.titre} » (${plage(l.el)}).`), 300);
    return true;
  }
  // Puces de la feuille courte : un toucher règle la catégorie, le jour, l'heure ou la durée
  TD.addEventListener('click', e => {
    const b = e.target.closest('.puce');
    if (!b || b.dataset.t) return;
    const d = b.dataset, dureeAct = U.edition.duree > 0 ? U.edition.duree : 60;
    const poserFin = (debut, du) => { champT('fin').value = hhmm(Math.min(debut + du, 1440) % 1440); };
    if (d.tCat) U.edition.cat = d.tCat;
    if (d.tJour) champT('date').value = d.tJour;
    if (d.tMoment) { U.edition.flou = true; U.edition.moment = d.tMoment; }
    if (d.tFlou) { const etait = U.edition.flou && !U.edition.moment; U.edition.flou = !etait; U.edition.moment = null; if (!U.edition.flou && versMin(champT('debut').value) === 0) { champT('debut').value = '09:00'; poserFin(540, dureeAct); } }
    if (d.tNj) U.edition.nj = +d.tNj;
    if (d.tHeure) { U.edition.flou = false; U.edition.moment = null; champT('debut').value = hhmm(+d.tHeure); poserFin(+d.tHeure, dureeAct); }
    if (d.tDuree) { U.edition.duree = +d.tDuree; const deb = versMin(champT('debut').value); if (deb != null) poserFin(deb, +d.tDuree); }
    majTache();
    const sel = d.tCat ? `[data-t-cat="${CSS.escape(d.tCat)}"]` : d.tJour ? `[data-t-jour="${d.tJour}"]` : d.tMoment ? `[data-t-moment="${d.tMoment}"]` : d.tFlou ? '[data-t-flou]' : d.tNj ? `[data-t-nj="${d.tNj}"]` : d.tHeure ? `[data-t-heure="${d.tHeure}"]` : `[data-t-duree="${d.tDuree}"]`;
    const f = TD.querySelector(sel); if (f) f.focus();
  });
  TD.addEventListener('click', async e => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    const a = b.dataset.t;
    if (a === 'annuler') { TD.close(); return; }
    if (a === 'cat') { ouvrirChoixCat(U.edition.cat, id => { U.edition.cat = id; majTache(); $('#t-cat').focus(); }); return; }
    if (a === 'minuteur') { const o = U.edition.o; TD.close(); demarrerMinuteur(o); sauver(); ouvrirMinuteur(); return; }
    if (a === 'supprimer') {
      const o = U.edition.o;
      let portee = 'une';
      if (o.el.rep) { portee = await demanderPortee('Supprimer'); if (!portee) return; }
      else if (!(await demander('Supprimer ?', `« ${o.el.titre} » sera supprimée.`, [{ texte: 'Supprimer', valeur: true, danger: true }, { texte: 'Annuler', valeur: false, clair: true }]))) return;
      if (S.payes[o.cle] && o.el.type === 'tache') { reprendre(o.cle); U.decoche = true; }
      supprimerOcc(o, portee);
      sauver();
      TD.close();
      U.selection = null;
      render();
      dire({ tache: 'Tâche supprimée.', evenement: 'Événement supprimé.', libre: 'Temps pour moi supprimé.', sansecran: 'Moment sans écran supprimé.' }[o.el.type]);
    }
  });
  TD.addEventListener('close', () => { U.edition = null; if (U.brouillon && U.brouillon.bulle) return render('bulle'); if (U.brouillon) { U.brouillon = null; render(); } });   // « Plus d'options » annulé : on retrouve la bulle

  // ---------- Choisir une catégorie ----------
  const CC = $('#choix-cat');
  let choixCatRetour = null;
  function ouvrirChoixCat(actuelle, retour) {
    choixCatRetour = retour;
    const liste = S.categories.filter(c => c.active || c.id === actuelle);
    $('#cc-corps').innerHTML = `<div class="groupe">${liste.map(c => `<button type="button" class="rang cat-rang" role="radio" aria-checked="${c.id === actuelle}" data-choix-cat="${esc(c.id)}">
        <span><span class="tuile" style="--c:${c.couleur}" aria-hidden="true">${c.icone}</span><span><b>${esc(c.nom)}</b><span class="sous">${c.objectif ? c.objectif + ' / semaine' : 'sans objectif'}</span></span></span>
        <span class="val">+${c.points} pts${c.id === actuelle ? ' ' + ICONE.coche : ''}</span></button>`).join('')}</div>
      <button type="button" class="lien fort" data-action-cc="gerer">Gérer les catégories ${ICONE.fleche}</button>`;
    CC.querySelector('[data-fermer]').innerHTML = ICONE.croix;
    CC.showModal();
    const actif = CC.querySelector('[aria-checked="true"]');
    if (actif) actif.focus();
  }
  CC.addEventListener('click', e => {
    const b = e.target.closest('[data-choix-cat]');
    if (b) { const r = choixCatRetour; CC.close(); if (r) r(b.dataset.choixCat); return; }
    if (e.target.closest('[data-action-cc="gerer"]')) { CC.close(); ouvrirCategories(); }
  });
