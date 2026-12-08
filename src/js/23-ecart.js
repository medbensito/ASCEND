  // ---------- Après un écart : trois questions, aucun reproche ----------
  const AVANT = [['lit', 'Au lit'], ['echec', 'Après un échec'], ['ennui', 'L\'ennui'], ['deborde', 'Débordé'], ['autre', 'Autre']];
  const versLocal = t => { const d = new Date(t); return `${dk(d)}T${deux(d.getHours())}:${deux(d.getMinutes())}`; };
  const texteVictoires = v => v === 1 ? 'Ta victoire reste' : v ? `Tes ${v} victoires restent` : 'Tes victoires à venir compteront';
  function htmlEcart() {
    const n = joursSansPMO(), v = S.pmo.victoires, best = meilleureSerie();
    return `<div class="e-haut"><button type="button" class="rond" data-a="retour" aria-label="Retour">${ICONE.retour}</button></div>
      <h1 class="e-titre">D'accord.<br>On repart.</h1>
      <p class="e-sous">Le compteur de jours repart${n ? ` après ${pluriel(n, 'jour')}` : ''}. <strong>${texteVictoires(v)}</strong>${best ? `, et ta meilleure série aussi&nbsp;: ${pluriel(best, 'jour')}` : ''}.</p>
      <form class="questions" id="ecart" novalidate>
        <fieldset class="q-carte quand"><legend>Quand&nbsp;?</legend>
          <div class="puces"><label><input type="radio" name="quand" value="instant" checked>À l'instant</label><label><input type="radio" name="quand" value="heure">Il y a une heure</label><label><input type="radio" name="quand" value="autre">Plus tôt</label></div>
          <label class="champ quand-autre">Le jour et l'heure<input type="datetime-local" id="ec-quand" value="${versLocal(Date.now())}" max="${versLocal(Date.now())}"></label></fieldset>
        <fieldset class="q-carte"><legend>Juste avant, c'était…</legend>
          <div class="puces">${AVANT.map(([k, t]) => `<label><input type="radio" name="avant" value="${k}"${estNuit() && k === 'lit' ? ' checked' : ''}>${t}</label>`).join('')}</div></fieldset>
        <fieldset class="q-carte"><legend>La prochaine fois</legend>
          <div class="si-alors">
            <label><span>Si</span><input id="ec-si" maxlength="90" value="${esc(S.plans.si)}" aria-label="Si…"></label>
            <label><span>alors</span><input id="ec-alors" maxlength="90" value="${esc(S.plans.alors)}" aria-label="alors…"></label>
          </div></fieldset>
        <div class="matin-bas"><button type="submit" class="bouton majorelle">Repartir</button></div>
      </form>`;
  }
  function validerEcart() {
    const p = photo(), choix = ($('input[name="quand"]:checked') || {}).value || 'instant';
    const q = $('#ec-quand').value;
    const le = choix === 'heure' ? Date.now() - 3600e3 : choix === 'autre' && q ? Math.min(Date.now(), new Date(q).getTime() || Date.now()) : Date.now();
    const avant = ($('input[name="avant"]:checked') || {}).value || null;
    const si = $('#ec-si').value.trim(), alors = $('#ec-alors').value.trim();
    const planChange = (si && si !== S.plans.si) || (alors && alors !== S.plans.alors);
    noterEcart({ le, avant, si, alors });
    if (si) S.plans.si = si;
    if (alors) S.plans.alors = alors;
    sauver();
    allerA('maintenant');
    dire(`On repart. ${texteVictoires(S.pmo.victoires)}.${planChange ? ' Ton plan est noté.' : ''}`, () => retablir(p, 'Écart retiré.'));
  }
