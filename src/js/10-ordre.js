  // ---------- La journée et son ordre ----------
  // Une chose : { id, nom, pas, heure (minutes ou null), mini (texte ou ''), etat: null | 'fait' | 'mini' | 'demain' | 'parti', enMini, reports }
  function jour(k = aujourdhui()) { return S.jours[k] || null; }
  function jourOuvert(k = aujourdhui()) { const j = jour(k); return !!(j && j.ouvert); }
  const aFaire = c => !c.etat;
  const faite = c => c.etat === 'fait' || c.etat === 'mini';

  // L'ordre choisi par l'app : ce qui a une heure, à son heure ; sinon la plus importante d'abord quand l'énergie est là ;
  // les choses courtes (celles qui ont une version mini) d'abord quand l'énergie est basse. « Plus tard » renvoie à la fin.
  const AVANT_HEURE = 30;   // une chose à heure fixe passe devant 30 min avant son heure
  function ordre(j, m = minNow()) {
    if (!j) return [];
    const restes = j.choses.map((c, i) => ({ c, i })).filter(x => aFaire(x.c));
    const basse = j.energie === 'basse';
    const poids = ({ c, i }) => {
      if (c.heure != null && m >= c.heure - AVANT_HEURE) return [0, c.heure, 0, i];          // c'est l'heure
      if (c.heure != null) return [2, c.heure, 0, i];                                        // plus tard dans la journée
      if (j.ordreMain) return [1, 0, 0, i];                                                  // l'ordre que tu as glissé
      return [1, c.reports || 0, basse && c.mini ? 0 : 1, i];                                // l'importance (l'ordre du matin)
    };
    const cmp = (a, b) => { const pa = poids(a), pb = poids(b); for (let n = 0; n < 4; n++) if (pa[n] !== pb[n]) return pa[n] - pb[n]; return 0; };
    return restes.sort(cmp).map(x => x.c);
  }
  // Pourquoi cette chose maintenant : la phrase sous le titre de la carte
  function raison(j, c, m = minNow()) {
    if (c.heure != null && m >= c.heure - AVANT_HEURE) return m < c.heure ? `Prévu à ${hhmm(c.heure)}. Prépare-toi.` : `Prévu à ${hhmm(c.heure)}. C'est l'heure.`;
    if (c.heure != null) return `Prévu à ${hhmm(c.heure)}. Rien d'autre avant.`;
    if (enMini(j, c)) return 'Énergie basse : la version mini suffit.';
    if (c.reports) return c.reports > 1 ? `Remis à plus tard ${enLettres(c.reports)} fois. Commence petit.` : 'Remis à plus tard une fois. Commence petit.';
    const restes = j.choses.filter(aFaire);
    if (restes[0] === c && j.choses.filter(faite).length === 0) return j.energie === 'haute' ? 'Le plus important d\'abord, pendant que l\'énergie est là.' : 'Le plus important d\'abord.';
    return 'La suite de ta journée.';
  }
  const enMini = (j, c) => !!c.mini && !c.versionEntiere && (c.enMini || (j && j.energie === 'basse'));
  function avancement(j) {
    if (!j) return { faites: 0, total: 0 };
    const comptees = j.choses.filter(c => c.etat !== 'parti' && c.etat !== 'demain' || faite(c));
    return { faites: j.choses.filter(faite).length, total: comptees.length };
  }

  // ---------- PMO, sans honte ----------
  // Les jours sans PMO comptent depuis le dernier écart (ou le départ) ; les victoires ne repartent jamais à zéro.
  function joursSansPMO(t = Date.now()) { return Math.max(0, ecartJours(dk(new Date(S.pmo.depuis)), dk(new Date(t)))); }
  function meilleureSerie() { return Math.max(S.pmo.meilleure || 0, joursSansPMO()); }
  function ceMois() {
    const d = maintenant(), debut = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    return { victoires: S.sos.filter(s => s.issue === 'tenu' && s.le >= debut).length, ecarts: S.pmo.ecarts.filter(e => e.le >= debut).length };
  }
  function noterVictoire() { S.pmo.victoires += 1; }
  function noterEcart(e) {
    S.pmo.meilleure = Math.max(S.pmo.meilleure || 0, joursSansPMO(e.le));
    S.pmo.ecarts.push(e);
    S.pmo.depuis = Math.max(e.le, S.pmo.depuis);
  }

  // ---------- Le soir et la nuit ----------
  // Après l'heure du coucher (et jusqu'à 4 h), ou une fois « Bonne nuit » dit : l'app devient sombre, SOS et Bonne nuit seulement.
  function estNuit(m = minNow()) {
    const j = jour();
    if (j && j.bonneNuit) return true;
    if (j && j.debout) return false;   // « Pas encore » : la nuit attend le prochain « Bonne nuit »
    const c = S.reglages.coucher;
    return m >= c || m < BASCULE;
  }
  const estSoir = (m = minNow()) => m >= S.reglages.soir || m < BASCULE;

  // Ouvre la journée (le matin) : la première chose de demain, choisie la veille, arrive en tête
  function nouveauJour(k = aujourdhui()) {
    if (S.jours[k]) return S.jours[k];
    const j = { energie: null, choses: [], ouvert: false, bonneNuit: false, debout: false, telephone: null, reduite: false };
    if (S.demain && S.demain.pour === k) j.choses.push({ id: id(), nom: S.demain.nom, pas: S.demain.pas, heure: S.demain.heure ?? null, mini: '', etat: null, reports: 0 });
    // Ce qu'on a gardé pour demain, hier soir
    const hier = S.jours[decaler(k, -1)];
    if (hier) hier.choses.filter(c => c.etat === 'demain').forEach(c => {
      if (j.choses.length < MAX_CHOSES) j.choses.push({ id: id(), nom: c.nom, pas: c.pas, heure: null, duree: c.duree || null, mini: c.mini || '', etat: null, reports: 0 });
    });
    S.jours[k] = j;
    return j;
  }
  // Garde 120 jours de journées : assez pour les bilans du dimanche à venir
  function nettoyer() {
    const limite = decaler(aujourdhui(), -120);
    Object.keys(S.jours).forEach(k => { if (k < limite) delete S.jours[k]; });
    if (S.sos.length > 1000) S.sos = S.sos.slice(-1000);
  }
