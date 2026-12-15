(() => {
  'use strict';
  // ARISE : « J'ouvre l'app, elle me dit quoi faire. Une seule chose. »
  // Une seule page ; les données restent sur le téléphone (localStorage).
  const VERSION = 1;                 // format des données (sauvegarde)
  const EDITION = 10;                 // édition de l'app, comme le cache du service worker (arise-1)
  const CLE = 'arise-v1';
  const MAX_CHOSES = 5;
  const DUREES = [10, 15, 20, 30, 45, 60, 90, 120, 180];   // la durée d'une chose, en minutes, si on veut un minuteur
  const dureeTexte = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + deux(m % 60) : ''}`;
  const VAGUE = 90;                  // secondes de respiration guidée

  // ---------- Petits outils ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pluriel = (n, mot, pl) => `${n} ${n > 1 ? (pl || mot + 's') : mot}`;
  const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
  const NOMBRES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
  const enLettres = n => NOMBRES[n] || String(n);

  // ---------- Dates (clé de jour « AAAA-MM-JJ », heure locale) ----------
  const deux = n => String(n).padStart(2, '0');
  const dk = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
  const parse = k => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j); };
  const maintenant = () => new Date();
  // La journée d'ARISE change à 4 h : à 1 h du matin, on est encore « ce soir »
  const BASCULE = 4 * 60;
  const minNow = () => { const d = maintenant(); return d.getHours() * 60 + d.getMinutes(); };
  const aujourdhui = () => { const d = maintenant(); if (d.getHours() * 60 + d.getMinutes() < BASCULE) d.setDate(d.getDate() - 1); return dk(d); };
  const decaler = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return dk(d); };
  const ecartJours = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const hhmm = m => `${Math.floor(m / 60) % 24} h${m % 60 ? ' ' + deux(m % 60) : ''}`;
  const versMin = t => { const r = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return r ? Number(r[1]) * 60 + Number(r[2]) : null; };
  const versHeure = m => m == null ? '' : `${deux(Math.floor(m / 60) % 24)}:${deux(m % 60)}`;
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const jourLong = k => { const d = parse(k); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
  const quandTexte = t => {
    const d = new Date(t), k = dk(d), auj = dk(maintenant());
    const h = `${d.getHours()}:${deux(d.getMinutes())}`;
    if (k === auj) return d.getHours() >= 18 ? `Ce soir, ${h}` : `Aujourd'hui, ${h}`;
    if (k === decaler(auj, -1)) return `Hier, ${h}`;
    return `${cap(jourLong(k))}, ${h}`;
  };

  // ---------- Les données ----------
  const vide = () => ({
    v: VERSION,
    depuis: aujourdhui(),
    prenom: '',
    jours: {},
    demain: null,              // { nom, pas } : la première chose de demain, choisie le soir
    pmo: { depuis: Date.now(), victoires: 0, meilleure: 0, ecarts: [] },
    sos: [],
    plans: {
      pmo: 'Sortir marcher 10 minutes.',
      mal: 'Sortir prendre l\'air 10 minutes, ou appeler quelqu\'un de confiance.',
      ennui: ['Marcher 15 minutes', 'Lire 10 pages', '20 pompes', 'Ranger une seule chose'],
      si: 'je suis au lit avec le téléphone,', alors: 'je le pose dans la cuisine.'
    },
    reglages: { soir: 21 * 60, coucher: 23 * 60, matin: 7 * 60 + 30, dimanche: 10 * 60 },
    enCours: null,             // { id, k, debut } : la chose lancée avec « Je m'y mets »
    rappels: rappelsVides(),
    coffre: coffreVide()
  });
  function rappelsVides() { return { actif: false, jeton: null, signature: null, majLe: null, erreur: null, nombre: 0, service: null }; }
  function coffreVide() { return { actif: false, derniere: null, envoiLe: null, signature: null, jours: [], erreur: null }; }
  let S;
  let erreurStockage = false;
  function lire() {
    try { const t = localStorage.getItem(CLE); return t ? JSON.parse(t) : null; } catch (e) { return null; }
  }
  // Complète les données lues (une version plus ancienne, une sauvegarde) avec ce qui manque
  function completer(d) {
    const base = vide();
    const r = Object.assign(base, d || {});
    r.pmo = Object.assign(vide().pmo, r.pmo || {});
    r.plans = Object.assign(vide().plans, r.plans || {});
    r.reglages = Object.assign(vide().reglages, r.reglages || {});
    r.rappels = Object.assign(rappelsVides(), r.rappels || {});
    r.coffre = Object.assign(coffreVide(), r.coffre || {});
    if (!Array.isArray(r.plans.ennui) || !r.plans.ennui.length) r.plans.ennui = vide().plans.ennui;
    if (!Array.isArray(r.sos)) r.sos = [];
    if (!Array.isArray(r.pmo.ecarts)) r.pmo.ecarts = [];
    if (!r.jours || typeof r.jours !== 'object') r.jours = {};
    Object.values(r.jours).forEach(j => { if (!Array.isArray(j.choses)) j.choses = []; });
    return r;
  }
  S = completer(lire());
  function ecrire() {
    try { localStorage.setItem(CLE, JSON.stringify(S)); erreurStockage = false; } catch (e) { erreurStockage = true; }
  }
  // Après chaque changement : enregistrer, puis prévenir la sauvegarde et les rappels
  function sauver() {
    ecrire();
    if (typeof planifierCoffre === 'function') planifierCoffre();
    if (typeof planifierSynchro === 'function') planifierSynchro();
  }

  // ---------- L'interface ----------
  const U = { ecran: null, sos: null, matin: null, toastMin: null };
  const ECRAN = $('#ecran');
  // Un message bref en bas de l'écran ; avec « Annuler » pendant 5 s quand le geste efface quelque chose
  function dire(t, annuler) {
    const el = $('#toast');
    el.textContent = t;
    if (annuler) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'toast-annuler'; b.textContent = 'Annuler';
      b.addEventListener('click', () => { effacerToast(); annuler(); });
      el.append(' ', b);
    }
    el.classList.toggle('actif', !!annuler);
    montrerToast(el);
    el.classList.add('vu');
    clearTimeout(U.toastMin);
    U.toastMin = setTimeout(effacerToast, annuler ? 5000 : 3200);
  }
  // Au premier plan, même au-dessus d'une feuille ouverte : le toast se place dans la feuille (sinon elle le rendrait inerte)
  function montrerToast(el) {
    const hote = [...document.querySelectorAll('dialog[open]')].filter(d => { try { return d.matches(':modal'); } catch (e) { return true; } }).pop() || document.body;
    if (el.parentElement !== hote) hote.append(el);
    if (el.showPopover) { try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch (e) { /* ancien Safari */ } }
  }
  // Une feuille se ferme avec le toast dedans : il revient dans la page, toujours visible
  document.addEventListener('close', e => { const el = $('#toast'); if (el && e.target.contains(el)) montrerToast(el); }, true);
  function effacerToast() { clearTimeout(U.toastMin); $('#toast').classList.remove('vu', 'actif'); }
  // Une photo des données, pour annuler un geste qui efface
  const photo = () => JSON.stringify(S);
  function retablir(p, msg) { S = completer(JSON.parse(p)); sauver(); render(); if (msg) dire(msg); }
  const ICONE = {
    fleche: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    chevron: '<svg width="8" height="13" viewBox="0 0 8 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5l5 5-5 5"/></svg>',
    croix: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    retour: '<svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2L2 8l6 6"/></svg>',
    poubelle: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
    poignee: '<svg width="14" height="20" viewBox="0 0 14 20" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="1.8"/><circle cx="10" cy="4" r="1.8"/><circle cx="4" cy="10" r="1.8"/><circle cx="10" cy="10" r="1.8"/><circle cx="4" cy="16" r="1.8"/><circle cx="10" cy="16" r="1.8"/></svg>',
    monter: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    coche: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    maintenant: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="12" rx="3.5"/><path d="M6.5 18.5h11M9 21.5h6"/></svg>',
    suivi: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/></svg>',
    faite: '<svg class="coche-faite" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11"/><path d="M6.5 11.5l3 3 6-7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    reste: '<svg class="coche-reste" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" stroke-width="1.6"/></svg>',
    lune: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'
  };

  // Couleur de fond de l'écran : la page, la bande de la barre d'état et la couleur du thème la suivent.
  // Le soir (et sur les écrans du soir), les écrans clairs et les feuilles passent en encre.
  function fond(nom, sombre) {
    const R = document.documentElement;
    R.dataset.fond = nom;
    R.classList.toggle('sombre', !!sombre);
    const c = getComputedStyle(R).getPropertyValue('--fond').trim();
    const m = $('meta[name="theme-color"]');
    if (m && c && m.content !== c) m.content = c;
  }
