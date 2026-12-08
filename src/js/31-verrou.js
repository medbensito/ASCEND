  // ---------- Verrou Face ID ----------
  // Une clé d'accès (passkey) propre à ARISE, dans le trousseau de l'iPhone. Demandée à l'ouverture et au retour après
  // le délai choisi : Face ID, ou le code de l'iPhone si Face ID échoue. Réglages gardés sur l'appareil, hors des données.
  const CLE_VERROU = 'arise-verrou';
  const VR = $('#verrou');
  const DELAIS_VERROU = [[0, 'Dès que je quitte ARISE'], [1, 'Après 1 min'], [5, 'Après 5 min'], [15, 'Après 15 min'], [60, 'Après 1 h']];
  const BIO = IOS ? 'Face ID' : 'le déverrouillage de l\'appareil';
  const V = { conf: { actif: false, id: null, uid: null, delai: 1 }, etat: 'ouvert', quitteLe: null, abort: null, pause: false, dispo: undefined };
  try { Object.assign(V.conf, JSON.parse(localStorage.getItem(CLE_VERROU)) || {}); } catch (e) { /* pas de verrou */ }
  if (!V.conf.id) V.conf.actif = false;
  const garderVerrou = () => { try { localStorage.setItem(CLE_VERROU, JSON.stringify(V.conf)); } catch (e) { /* plein */ } };
  const enB64u = u8 => { let t = ''; u8.forEach(o => { t += String.fromCharCode(o); }); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const deB64u = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)), c => c.charCodeAt(0));
  async function preparerVerrou() {
    if (V.dispo !== undefined) return V.dispo;
    let ok = false;
    try { ok = !!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { ok = false; }
    V.dispo = ok;
    return ok;
  }
  // Les requêtes WebAuthn partent sans attente avant l'appel : Safari les veut au plus près du toucher
  async function creerCle() {
    const uidCle = V.conf.uid ? deB64u(V.conf.uid) : crypto.getRandomValues(new Uint8Array(16));
    const defi = crypto.getRandomValues(new Uint8Array(32));
    V.pause = true;
    try {
      const c = await navigator.credentials.create({ publicKey: {
        rp: { name: 'ARISE' }, user: { id: uidCle, name: 'ARISE', displayName: 'ARISE' }, challenge: defi,
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred', requireResidentKey: false },
        timeout: 120000, attestation: 'none' } });
      const cd = JSON.parse(new TextDecoder().decode(c.response.clientDataJSON));
      if (cd.type !== 'webauthn.create' || cd.challenge !== enB64u(defi) || cd.origin !== location.origin) throw new Error('reponse');
      if (c.response.getAuthenticatorData && !(new Uint8Array(c.response.getAuthenticatorData())[32] & 0x04)) throw new Error('reponse');
      const ancien = V.conf.id, nouveau = enB64u(new Uint8Array(c.rawId));
      Object.assign(V.conf, { actif: true, id: nouveau, uid: enB64u(uidCle), creeLe: Date.now() });
      garderVerrou();
      if (ancien && ancien !== nouveau) oublierCle(ancien);
    } finally { V.pause = false; }
  }
  function oublierCle(idCle) {
    try { if (PublicKeyCredential.signalUnknownCredential) PublicKeyCredential.signalUnknownCredential({ rpId: location.hostname, credentialId: idCle }).catch(() => {}); } catch (e) { /* facultatif */ }
  }
  async function demanderFaceID() {
    if (V.abort) V.abort.abort();
    const ctrl = V.abort = new AbortController();
    const defi = crypto.getRandomValues(new Uint8Array(32));
    V.pause = true;
    try {
      const a = await navigator.credentials.get({ publicKey: { challenge: defi, allowCredentials: [{ type: 'public-key', id: deB64u(V.conf.id), transports: ['internal'] }], userVerification: 'required', timeout: 120000 }, signal: ctrl.signal });
      if (ctrl !== V.abort) return 'remplace';
      const ad = new Uint8Array(a.response.authenticatorData);
      const cd = JSON.parse(new TextDecoder().decode(a.response.clientDataJSON));
      return (ad[32] & 0x05) === 0x05 && cd.type === 'webauthn.get' && cd.challenge === enB64u(defi) && cd.origin === location.origin && enB64u(new Uint8Array(a.rawId)) === V.conf.id ? 'ok' : 'echec';
    } catch (e) { return ctrl !== V.abort ? 'remplace' : 'echec'; }
    finally { if (ctrl === V.abort) { V.abort = null; V.pause = false; } }
  }
  const texteCreation = e => e && e.name === 'NotAllowedError' ? 'Activation annulée.' : e && e.name === 'SecurityError' ? 'Le verrou ne marche que depuis l\'adresse d\'ARISE (https).' : 'Impossible de créer la clé sur cet appareil.';
  function montrerVerrou(etat) {
    V.etat = etat;
    $('#vr-ouvrir').textContent = IOS ? 'Déverrouiller avec Face ID' : 'Déverrouiller';
    $('#vr-lien-aide').textContent = IOS ? 'Face ID ne marche plus ?' : 'Le déverrouillage ne marche plus ?';
    $('#vr-erreur').textContent = '';
    $('#vr-aide').hidden = true;
    $('#vr-lien-aide').setAttribute('aria-expanded', 'false');
    if (!VR.open) VR.showModal();
  }
  function verrouiller(auto) { montrerVerrou('verrouille'); if (auto) essayerDeverrouiller(true); }
  function essayerDeverrouiller(auto) {
    demanderFaceID().then(r => {
      if (r === 'ok') return deverrouiller();
      if (r === 'echec' && !auto && VR.open) $('#vr-erreur').textContent = `${IOS ? 'Face ID n\'a' : 'Le déverrouillage n\'a'} pas abouti. Réessaie.`;
    });
  }
  function deverrouiller(msg) {
    V.etat = 'ouvert';
    if (VR.open) VR.close();
    render();
    if (msg) dire(msg);
  }
  VR.addEventListener('cancel', e => e.preventDefault());
  VR.addEventListener('close', () => { if (V.etat !== 'ouvert') VR.showModal(); });
  VR.addEventListener('click', e => {
    const b = e.target.closest('[data-vr]');
    if (!b) return;
    const a = b.dataset.vr;
    if (a === 'ouvrir') essayerDeverrouiller(false);
    if (a === 'aide') { const o = $('#vr-aide').hidden; $('#vr-aide').hidden = !o; b.setAttribute('aria-expanded', String(o)); }
    if (a === 'nouvelle') creerCle().then(() => deverrouiller('Nouvelle clé créée : le verrou est de nouveau prêt.')).catch(err => { $('#vr-erreur').textContent = texteCreation(err); });
  });
  // En quittant l'app, un voile cache l'écran tout de suite ; au retour, Face ID après le délai choisi
  document.addEventListener('visibilitychange', () => {
    if (!V.conf.actif || V.pause) return;
    if (document.hidden) { if (V.etat === 'ouvert') { V.quitteLe = Date.now(); montrerVerrou('voile'); } return; }
    if (V.etat !== 'voile') return;
    if (Date.now() - (V.quitteLe || 0) >= V.conf.delai * 60000) verrouiller(true);
    else deverrouiller();
  });
  async function ouvrirVerrouReglage(msg) {
    const dispo = await preparerVerrou();
    const nomV = IOS ? 'Verrou Face ID' : 'Verrou';
    if (!dispo && !V.conf.actif) { feuille(`${enTeteFeuille(nomV)}<p class="f-note">${IOS ? 'Face ID n\'est pas disponible ici : il faut iOS 16 ou plus récent, avec Face ID ou un code configuré, et ARISE ouvert depuis son adresse https.' : 'Cet appareil ne propose pas de déverrouillage (empreinte, visage ou code) aux sites web.'}</p>`); return; }
    feuille(`${enTeteFeuille(nomV)}
      <p class="f-note" role="status">${esc(msg || (V.conf.actif ? `Verrou actif : ${BIO} à l'ouverture.` : `ARISE parle de sujets personnels. Le verrou demande ${IOS ? 'Face ID' : 'ton empreinte, ton visage ou ton code'} à l'ouverture, et au retour après quelques minutes ailleurs.`))}</p>
      ${V.conf.actif ? `<label class="champ">Verrouiller<select id="vr-delai">${DELAIS_VERROU.map(([m, n]) => `<option value="${m}"${m === V.conf.delai ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <div class="f-actions"><button type="button" class="bouton majorelle" data-f="maintenant">Verrouiller maintenant</button><button type="button" class="bouton clair" data-f="desactiver">Désactiver le verrou</button></div>`
      : `<div class="f-actions"><button type="button" class="bouton majorelle" data-f="activer">Activer le verrou${IOS ? ' Face ID' : ''}</button></div>`}`, {
      activer: () => creerCle().then(() => { render(); ouvrirVerrouReglage(`Verrou activé. ${IOS ? 'Face ID sera demandé' : 'Le déverrouillage sera demandé'} à la prochaine ouverture.`); }).catch(err => ouvrirVerrouReglage(texteCreation(err))),
      maintenant: () => { FE.close(); verrouiller(false); },
      desactiver: () => demanderFaceID().then(r => {
        if (r !== 'ok') return ouvrirVerrouReglage(`${IOS ? 'Face ID n\'a' : 'Le déverrouillage n\'a'} pas abouti : le verrou reste actif.`);
        oublierCle(V.conf.id); Object.assign(V.conf, { actif: false, id: null }); garderVerrou(); render(); ouvrirVerrouReglage('Verrou désactivé.');
      })
    });
    const sel = $('#vr-delai'); if (sel) sel.addEventListener('change', () => { V.conf.delai = Number(sel.value); garderVerrou(); });
  }
