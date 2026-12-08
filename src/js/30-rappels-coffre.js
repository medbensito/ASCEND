  // ---------- Rappels (notifications) ----------
  // ARISE calcule ses rappels des 14 prochains jours et les confie au service (le Worker Cloudflare de Guts, partagé),
  // qui les envoie à l'heure par Web Push. L'adresse du service est dans rappels.json.
  // Deux rappels seulement : le matin (faire la liste du jour). Celui du dimanche viendra avec l'écran du dimanche.
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const RAP = { service: undefined, cle: null, minuteur: null, enCours: false, reabonner: null };
  const COF = { minuteur: null, enCours: false, iter: 310000 };
  const installee = () => navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const pushPossible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const versOctets = c => { const b = atob(c.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((c.length + 3) % 4)); return Uint8Array.from(b, x => x.charCodeAt(0)); };
  async function serviceRappels() {
    if (RAP.service !== undefined) return RAP.service;
    try {
      const r = await fetch('rappels.json', { cache: 'no-store' });
      const d = r.ok ? await r.json() : null;
      RAP.service = d && /^https?:\/\//.test(d.url || '') ? d.url.replace(/\/+$/, '') : null;
    } catch (e) { RAP.service = S.rappels.service || null; }
    if (RAP.service && RAP.service !== S.rappels.service) { S.rappels.service = RAP.service; ecrire(); }
    return RAP.service;
  }
  async function cleVapid() {
    if (RAP.cle) return RAP.cle;
    const url = await serviceRappels();
    if (!url) return null;
    try { RAP.cle = (await (await fetch(url + '/cle')).json()).cle; } catch (e) { return null; }
    return RAP.cle;
  }
  const enTete = () => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.rappels.jeton });
  async function activerRappels() {
    let perm;
    try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; }
    if (perm !== 'granted') { S.rappels.erreur = 'refuse'; ecrire(); return false; }
    try {
      const cle = RAP.cle || await cleVapid();
      if (!cle) throw new Error('service');
      const reg = await navigator.serviceWorker.ready;
      const abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: versOctets(cle) });
      const r = await fetch(RAP.service + '/abonner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ abonnement: abo.toJSON() }) });
      if (!r.ok) throw new Error('abonner');
      Object.assign(S.rappels, { jeton: (await r.json()).jeton, actif: true, erreur: null, signature: null });
      ecrire();
      await synchroniser(true);
      return true;
    } catch (e) { S.rappels.erreur = 'reseau'; ecrire(); return false; }
  }
  async function abonnementActuel(neuf) {
    try {
      const reg = await navigator.serviceWorker.ready;
      let abo = await reg.pushManager.getSubscription();
      if (abo && neuf) { try { await abo.unsubscribe(); } catch (e) { /* déjà mort */ } abo = null; }
      if (!abo && Notification.permission === 'granted') {
        const cle = await cleVapid();
        if (cle) abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: versOctets(cle) });
      }
      return abo ? abo.toJSON() : null;
    } catch (e) { return null; }
  }
  async function reinscrire() {
    const abo = await abonnementActuel();
    if (!abo) { S.rappels.erreur = 'perdu'; ecrire(); return false; }
    const r = await fetch(RAP.service + '/abonner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ abonnement: abo }) });
    if (!r.ok) return false;
    S.rappels.jeton = (await r.json()).jeton;
    ecrire();
    return true;
  }
  function calculerRappels() {
    const auj = aujourdhui(), debutJour = parse(auj).getTime(), res = [];
    for (let i = 0; i < 14; i++) {
      const k = decaler(auj, i), at = parse(k).getTime() + S.reglages.matin * 6e4;
      if (at > Date.now() && at >= debutJour && !(S.jours[k] && S.jours[k].ouvert))
        res.push({ at, titre: S.prenom ? `Bonjour, ${S.prenom}` : 'Bonjour', corps: 'Qu\'est-ce qui compte aujourd\'hui ? Deux minutes pour ta liste.', tag: 'matin-' + k });
    }
    return res;
  }
  const empreinte = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length; };
  function planifierSynchro() {
    if (!S.rappels || !S.rappels.actif) return;
    clearTimeout(RAP.minuteur);
    RAP.minuteur = setTimeout(() => synchroniser(), 2500);
  }
  async function synchroniser(forcer) {
    const R = S.rappels;
    if (!R.actif || !R.jeton || RAP.enCours) return;
    const url = await serviceRappels();
    if (!url) return;
    const liste = calculerRappels(), sig = empreinte(JSON.stringify(liste));
    if (!forcer && sig === R.signature && R.majLe && Date.now() - R.majLe < 12 * 3600e3) return;
    RAP.enCours = true;
    try {
      const corps = { rappels: liste };
      if (RAP.reabonner) corps.abonnement = RAP.reabonner;
      const r = await fetch(url + '/rappels', { method: 'PUT', headers: enTete(), body: JSON.stringify(corps) });
      if (r.status === 401) { RAP.enCours = false; if (await reinscrire()) return synchroniser(true); return; }
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      if (d.expire && !RAP.reabonner) {
        RAP.reabonner = await abonnementActuel(true);
        RAP.enCours = false;
        if (RAP.reabonner) return synchroniser(true);
        R.erreur = 'perdu'; ecrire(); return;
      }
      RAP.reabonner = null;
      Object.assign(R, { signature: sig, majLe: Date.now(), erreur: null, nombre: liste.length });
      ecrire();
    } catch (e) { R.erreur = 'reseau'; ecrire(); }
    finally { RAP.enCours = false; }
  }
  async function couperRappels() {
    const R = S.rappels;
    try { if (R.jeton && RAP.service) await fetch(RAP.service + '/abonner', { method: 'DELETE', headers: enTete() }); } catch (e) { /* oublié de lui-même */ }
    try { const abo = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (abo) await abo.unsubscribe(); } catch (e) { /* rien à défaire */ }
    Object.assign(R, { actif: false, jeton: null, signature: null, majLe: null, erreur: null });
    ecrire();
  }
  function texteRappels() {
    const R = S.rappels;
    if (!pushPossible() || (IOS && !installee())) return { note: IOS && !installee() ? 'Pour recevoir des rappels, ouvre ARISE depuis son icône sur l\'écran d\'accueil (dans Safari : Partager, puis Sur l\'écran d\'accueil).' : 'Ce navigateur ne peut pas recevoir de rappels.', possible: false };
    if (RAP.service === null) return { note: 'Le service de rappels ne répond pas pour l\'instant.', possible: false };
    if (!R.actif) return { note: R.erreur === 'refuse' ? 'Les notifications sont bloquées. Autorise-les dans Réglages de l\'iPhone, Notifications, ARISE, puis réessaie.' : R.erreur === 'reseau' ? 'Le service de rappels ne répond pas. Vérifie ta connexion et réessaie.' : 'Un rappel le matin pour faire ta liste du jour. Rien d\'autre.', possible: true };
    return { note: R.erreur === 'reseau' ? 'Dernière mise à jour impossible : ARISE réessaiera.' : R.erreur === 'perdu' ? 'Le téléphone a perdu l\'autorisation. Coupe puis réactive les rappels.' : 'Rappels activés.', possible: true };
  }
  async function ouvrirRappels(msg) {
    await serviceRappels();
    const R = S.rappels, t = texteRappels(), heures = [];
    for (let m = 5 * 60 + 30; m <= 10 * 60; m += 15) heures.push(m);
    feuille(`${enTeteFeuille('Rappels')}
      <p class="f-note" role="status">${esc(msg || t.note)}</p>
      ${R.actif ? `<label class="champ">Le matin, à<select id="r-matin">${heures.map(m => `<option value="${m}"${m === S.reglages.matin ? ' selected' : ''}>${hhmm(m)}</option>`).join('')}</select></label>
        <div class="f-actions"><button type="button" class="bouton majorelle" data-f="essai">Envoyer un essai</button><button type="button" class="bouton clair" data-f="couper">Couper les rappels</button></div>`
      : t.possible ? '<div class="f-actions"><button type="button" class="bouton majorelle" data-f="activer">Activer le rappel du matin</button></div>' : ''}`, {
      activer: async () => { const ok = await activerRappels(); render(); ouvrirRappels(ok ? 'Rappel du matin activé.' : null); },
      couper: async () => { await couperRappels(); render(); ouvrirRappels('Rappels coupés.'); },
      essai: async () => {
        try {
          await synchroniser(true);
          const d = await (await fetch(RAP.service + '/essai', { method: 'POST', headers: enTete(), body: JSON.stringify({ titre: 'ARISE', corps: 'Les rappels marchent.' }) })).json();
          ouvrirRappels(d.ok ? 'Essai envoyé : regarde ton téléphone.' : 'L\'essai n\'est pas passé. Coupe puis réactive les rappels.');
        } catch (e) { ouvrirRappels('Le service de rappels ne répond pas.'); }
      }
    });
    const sel = $('#r-matin');
    if (sel) sel.addEventListener('change', () => { S.reglages.matin = Number(sel.value); ecrire(); synchroniser(true); });
  }

  // ---------- Sauvegarde automatique chiffrée (coffre) ----------
  // Chiffrée sur l'appareil (AES-GCM, clé tirée du code de récupération par PBKDF2), déposée sur le service, 7 jours gardés.
  const CLE_CODE = 'arise-coffre-code';
  const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const lireCode = () => { try { return localStorage.getItem(CLE_CODE) || ''; } catch (e) { return ''; } };
  const garderCode = c => { try { if (c) localStorage.setItem(CLE_CODE, c); else localStorage.removeItem(CLE_CODE); } catch (e) { /* indisponible */ } };
  const nouveauCode = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => ALPHABET[b & 31]).join('');
  const normaliser = t => String(t || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V').replace(/[^0-9A-Z]/g, '');
  const formater = c => c.replace(/(.{4})(?=.)/g, '$1-');
  const codeValide = c => c.length === 20 && [...c].every(x => ALPHABET.includes(x));
  async function sha256hex(t) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))); return Array.from(h, b => b.toString(16).padStart(2, '0')).join(''); }
  const idCoffre = c => sha256hex('arise-coffre-id:' + c);
  const jetonCoffre = c => sha256hex('arise-coffre-ecriture:' + c);
  const enB64 = u8 => { let t = ''; for (let i = 0; i < u8.length; i += 0x8000) t += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(t); };
  const deB64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  async function cleCoffre(code, sel, iter) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  const fluxVers = async (u8, t) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(t)).arrayBuffer());
  async function chiffrerCoffre(code, texte) {
    let brut = new TextEncoder().encode(texte), gz = false;
    if (window.CompressionStream) { brut = await fluxVers(brut, new CompressionStream('gzip')); gz = true; }
    const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cleCoffre(code, sel, COF.iter), brut));
    return { v: 1, gz, iter: COF.iter, sel: enB64(sel), iv: enB64(iv), donnees: enB64(ct), le: Date.now() };
  }
  async function dechiffrerCoffre(code, b) {
    let brut = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(b.iv) }, await cleCoffre(code, deB64(b.sel), b.iter || COF.iter), deB64(b.donnees)));
    if (b.gz) brut = await fluxVers(brut, new DecompressionStream('gzip'));
    return JSON.parse(new TextDecoder().decode(brut));
  }
  const texteCopie = () => JSON.stringify(Object.assign({}, S, { rappels: undefined, coffre: undefined, enCours: undefined }));
  function planifierCoffre() {
    const C = S.coffre;
    if (!C || !C.actif) return;
    clearTimeout(COF.minuteur);
    COF.minuteur = setTimeout(() => envoyerCoffre(), Math.max(20000, (C.envoiLe || 0) + 10 * 60000 - Date.now()));
  }
  async function envoyerCoffre(forcer) {
    const C = S.coffre, code = lireCode();
    if (!C.actif || !code || COF.enCours) return false;
    const url = await serviceRappels();
    if (!url) return false;
    const texte = texteCopie(), sig = empreinte(texte);
    if (!forcer && sig === C.signature) return true;
    COF.enCours = true;
    try {
      const corps = await chiffrerCoffre(code, texte);
      const r = await fetch(`${url}/coffre/${await idCoffre(code)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await jetonCoffre(code) }, body: JSON.stringify(corps) });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      Object.assign(C, { signature: sig, derniere: Date.now(), envoiLe: Date.now(), jours: d.jours || [], erreur: null });
      ecrire();
      return true;
    } catch (e) { Object.assign(C, { erreur: 'reseau', envoiLe: Date.now() }); ecrire(); return false; }
    finally { COF.enCours = false; }
  }
  function statutCoffre() {
    const C = S.coffre;
    if (C.erreur === 'reseau') return 'Dernière copie impossible : le service ne répond pas. ARISE réessaiera.';
    if (!C.derniere) return 'Sauvegarde automatique active.';
    const d = new Date(C.derniere);
    return `Sauvegarde active. Dernière copie : ${quandTexte(C.derniere).toLowerCase()}${(C.jours || []).length ? `, ${pluriel(C.jours.length, 'jour')} gardé${C.jours.length > 1 ? 's' : ''}` : ''}.`;
  }
  async function ouvrirCoffreReglage(msg) {
    await serviceRappels();
    const C = S.coffre;
    if (RAP.service === null) { feuille(`${enTeteFeuille('Sauvegarde chiffrée')}<p class="f-note">La sauvegarde a besoin du service, qui ne répond pas pour l'instant.</p>`); return; }
    feuille(`${enTeteFeuille('Sauvegarde chiffrée')}
      <p class="f-note" role="status">${esc(msg || (C.actif ? statutCoffre() : 'ARISE peut garder une copie chiffrée de tes données, chaque jour. Toi seul pourras la relire, avec ton code de récupération.'))}</p>
      <div class="f-actions">${C.actif ? `<button type="button" class="bouton majorelle" data-f="maintenant">Sauvegarder maintenant</button>
          <button type="button" class="bouton clair" data-f="code">Voir mon code</button><button type="button" class="bouton clair" data-f="restaurer">Restaurer une sauvegarde</button>
          <button type="button" class="lien" data-f="arreter">Arrêter la sauvegarde</button>`
        : `<button type="button" class="bouton majorelle" data-f="nouveau">Activer la sauvegarde</button><button type="button" class="bouton clair" data-f="restaurer">Restaurer avec un code</button>`}</div>`, {
      maintenant: async () => { ouvrirCoffreReglage('Copie en cours…'); const ok = await envoyerCoffre(true); ouvrirCoffreReglage(ok ? null : 'La copie n\'est pas passée : le service ne répond pas.'); },
      code: () => montrerCode(lireCode(), false),
      nouveau: () => montrerCode(nouveauCode(), true),
      restaurer: () => restaurerCoffre(),
      arreter: async () => {
        FE.close();
        const choix = await demander('Arrêter la sauvegarde ?', 'Les copies déjà faites restent 7 jours sur le service, lisibles avec ton code. Tu peux aussi les effacer.',
          [{ texte: 'Arrêter', valeur: 'arreter' }, { texte: 'Arrêter et effacer les copies', valeur: 'effacer', classe: 'clair' }, { texte: 'Annuler', valeur: null, classe: 'clair' }]);
        if (!choix) return;
        const code = lireCode();
        if (choix === 'effacer' && code) { try { await fetch(`${await serviceRappels()}/coffre/${await idCoffre(code)}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + await jetonCoffre(code) } }); } catch (e) { /* gardées 7 jours au plus */ } }
        clearTimeout(COF.minuteur); garderCode(''); S.coffre = coffreVide(); ecrire(); render();
        dire(choix === 'effacer' ? 'Sauvegarde arrêtée, copies effacées.' : 'Sauvegarde arrêtée.');
      }
    });
  }
  function montrerCode(code, nouveau) {
    feuille(`${enTeteFeuille('Ton code')}
      <p class="f-note">${nouveau ? 'Voici ton code de récupération. Garde-le en lieu sûr : Notes, gestionnaire de mots de passe ou papier. Sans lui, personne ne peut relire tes sauvegardes, pas même toi.' : 'Ton code de récupération. Il sert à relire tes sauvegardes sur un autre téléphone.'}</p>
      <p class="code-coffre">${formater(code)}</p>
      <p class="f-erreur" id="f-erreur" role="status"></p>
      <div class="f-actions"><button type="button" class="bouton clair" data-f="copier">Copier le code</button>
        ${nouveau ? `<label class="bascule-rang" style="margin-top:0"><span>J'ai gardé mon code en lieu sûr</span><input class="bascule" type="checkbox" role="switch" id="cf-note"></label>
        <button type="button" class="bouton majorelle" data-f="activer" disabled>Activer la sauvegarde</button>` : ''}</div>`, {
      copier: async () => { try { await navigator.clipboard.writeText(formater(code)); $('#f-erreur').textContent = 'Code copié.'; } catch (e) { $('#f-erreur').textContent = 'Copie impossible : sélectionne le code et copie-le.'; } },
      activer: async () => {
        garderCode(code); S.coffre = Object.assign(coffreVide(), { actif: true }); ecrire();
        ouvrirCoffreReglage('Première copie en cours…');
        const ok = await envoyerCoffre(true); render(); ouvrirCoffreReglage(ok ? 'Sauvegarde active. Première copie faite.' : null);
      }
    });
    const n = $('#cf-note'); if (n) n.addEventListener('change', () => { FC.querySelector('[data-f="activer"]').disabled = !n.checked; });
  }
  function restaurerCoffre(msg, trouve) {
    feuille(`${enTeteFeuille('Restaurer')}
      <p class="f-note">Entre ton code de récupération. Ce que tu restaures remplacera ce qu'il y a sur ce téléphone.</p>
      <label class="champ">Code de récupération<input id="cf-code" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" value="${esc(trouve ? formater(trouve.code) : '')}"></label>
      ${trouve ? `<fieldset class="groupe"><legend>Sauvegardes disponibles</legend><div class="puces">${trouve.jours.map((j, i) => `<label><input type="radio" name="cf-jour" value="${j}"${i === 0 ? ' checked' : ''}>${esc(cap(jourLong(j)))}</label>`).join('')}</div></fieldset>` : ''}
      <p class="f-erreur" id="f-erreur" role="alert">${esc(msg || '')}</p>
      <div class="f-actions">${trouve ? '<button type="button" class="bouton majorelle" data-f="appliquer">Restaurer</button>' : '<button type="submit" class="bouton majorelle">Chercher mes sauvegardes</button>'}</div>`, {
      valider: async () => {
        const code = normaliser($('#cf-code').value);
        if (!codeValide(code)) { $('#f-erreur').textContent = 'Ce code n\'a pas le bon format : 20 lettres et chiffres.'; $('#cf-code').focus(); return; }
        $('#f-erreur').textContent = 'Recherche…';
        try {
          const r = await fetch(`${await serviceRappels()}/coffre/${await idCoffre(code)}`);
          if (r.status === 404) { $('#f-erreur').textContent = 'Aucune sauvegarde trouvée pour ce code.'; return; }
          if (!r.ok) throw new Error(r.status);
          const jours = (await r.json()).jours || [];
          restaurerCoffre(`${pluriel(jours.length, 'sauvegarde')} trouvée${jours.length > 1 ? 's' : ''}.`, { code, jours });
        } catch (e) { $('#f-erreur').textContent = 'Le service ne répond pas. Réessaie dans un moment.'; }
      },
      appliquer: async () => {
        const choix = FC.querySelector('input[name="cf-jour"]:checked');
        if (!choix) return;
        let d;
        try {
          const r = await fetch(`${await serviceRappels()}/coffre/${await idCoffre(trouve.code)}/${choix.value}`);
          if (!r.ok) throw new Error(r.status);
          d = await dechiffrerCoffre(trouve.code, await r.json());
          if (!d || !d.jours || !d.pmo) throw new Error('format');
        } catch (e) { $('#f-erreur').textContent = 'Impossible de relire cette sauvegarde avec ce code.'; return; }
        FE.close();
        const ok = await demander('Restaurer cette sauvegarde ?', `${cap(jourLong(choix.value))}. Elle remplacera ce qu'il y a sur ce téléphone.`, [{ texte: 'Restaurer', valeur: true }, { texte: 'Annuler', valeur: false }]);
        if (!ok) return;
        const rap = S.rappels;
        S = completer(d); S.rappels = rap;
        garderCode(trouve.code);
        S.coffre = Object.assign(coffreVide(), { actif: true, derniere: Date.now(), jours: trouve.jours, signature: empreinte(texteCopie()) });
        sauver(); allerA(null); dire('Sauvegarde restaurée.');
      }
    }, '#cf-code');
  }
