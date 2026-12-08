  // ---------- Le soir : 2 minutes ----------
  function htmlSoir() {
    const j = jour() || nouveauJour(), f = j.choses.filter(faite), minis = f.filter(c => c.etat === 'mini').length;
    const restes = j.choses.filter(c => !faite(c) && c.etat !== 'parti');
    const bilan = !j.choses.length ? 'Pas de liste aujourd\'hui. Demain, on commence par une seule chose.'
      : !f.length ? 'Rien de coché aujourd\'hui. Ce n\'est pas un verdict : demain, une seule chose.'
      : `${cap(enLettres(f.length))} ${f.length > 1 ? 'choses faites' : 'chose faite'}${minis ? `, dont ${enLettres(minis)} en version mini. Ça compte pareil` : ''}.`;
    const ligne = c => faite(c)
      ? `<li><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="#ffd23a"/><path d="M6.5 11.5l3 3 6-7" fill="none" stroke="#15143a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span class="quoi">${esc(c.nom)}<span class="masque"> : faite</span></span>${c.etat === 'mini' ? '<small>mini</small>' : ''}</li>`
      : `<li class="reste"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.6"/></svg>
          <span class="quoi">${esc(c.nom)}<span class="s-actions">
          <button type="button" class="petit-blanc" data-a="garder" data-id="${c.id}" aria-pressed="${c.etat === 'demain'}" aria-label="${esc(c.nom)} : pour demain">${c.etat === 'demain' ? 'Pour demain' : 'Demain'}</button>
          <button type="button" class="petit-lien" data-a="laisser" data-id="${c.id}" aria-label="${esc(c.nom)} : laisser partir">Laisser partir</button></span></span></li>`;
    const d = S.demain && S.demain.pour === decaler(aujourdhui(), 1) ? S.demain : null;
    const salut = S.prenom ? `Bonsoir, ${esc(S.prenom)}.` : 'Bonsoir.';
    return `<div class="e-haut"><button type="button" class="rond" data-a="retour" aria-label="Retour">${ICONE.retour}</button></div>
      <h1 class="e-titre" style="margin-top:14px">${salut}</h1>
      <p class="e-sous">${bilan}</p>
      ${j.choses.length ? `<ul class="s-liste">${[...f, ...restes].map(ligne).join('')}</ul>` : ''}
      <div class="demain">${d ? `<button type="button" class="demain-carte" data-a="demain"><h2>Demain, ${esc(d.nom.charAt(0).toLowerCase() + d.nom.slice(1))}${d.heure != null ? ` à ${hhmm(d.heure)}` : ''}</h2>
          <p>Premier pas&nbsp;: ${esc(d.pas.charAt(0).toLowerCase() + d.pas.slice(1))}</p><span class="masque"> Modifier</span></button><div class="demain-pile" aria-hidden="true"></div>`
        : `<button type="button" class="demain-vide" data-a="demain"><b>La première chose de demain</b><span>Choisis-la ce soir : demain matin, elle t'attendra.</span></button>`}</div>
      <label class="bascule-rang"><span>Ton téléphone dort hors de la chambre</span>
        <input class="bascule" type="checkbox" role="switch" data-a="telephone"${j.telephone ? ' checked' : ''}></label>
      <div class="bas-de-page"><button type="button" class="bouton citron" data-a="bonne-nuit">Bonne nuit</button></div>`;
  }
  function feuilleDemain() {
    const d = S.demain || {};
    feuille(`${enTeteFeuille('Demain, la première chose')}
      <p class="f-note">Une seule. Elle sera en tête de ta liste demain matin.</p>
      <label class="champ">La chose<input id="c-nom" maxlength="60" value="${esc(d.nom || '')}" placeholder="Ex. : sport" autocomplete="off"></label>
      <label class="champ">Son premier pas, à préparer ce soir si possible<input id="c-pas" maxlength="140" value="${esc(d.pas || '')}" placeholder="Ex. : poser mes baskets devant la porte" autocomplete="off"></label>
      <label class="champ">Heure<input id="c-heure" type="time" value="${versHeure(d.heure)}"></label>
      <p class="f-erreur" id="f-erreur" role="alert"></p>
      <div class="f-actions"><button type="submit" class="bouton majorelle">C'est noté</button></div>`, {
      valider: () => {
        const nom = $('#c-nom').value.trim(), pas = $('#c-pas').value.trim();
        if (!nom) { $('#f-erreur').textContent = 'Donne un nom à la première chose de demain.'; $('#c-nom').focus(); return; }
        if (!pas) { $('#f-erreur').textContent = 'Écris son premier pas, en 2 minutes.'; $('#c-pas').focus(); return; }
        S.demain = { nom, pas, heure: versMin($('#c-heure').value), pour: decaler(aujourdhui(), 1) };
        sauver(); FE.close(); render();
      }
    }, '#c-nom');
  }
  function htmlNuit() {
    const nom = S.prenom ? `, ${esc(S.prenom)}` : '';
    return `<h1 class="e-titre">Bonne nuit${nom}.</h1>
      <p class="e-sous">Pose le téléphone hors de la chambre. Si une envie arrive, SOS est là.</p>
      <div class="bas-de-page" style="margin-top:40px"><button type="button" class="bouton citron" data-a="dormir">Bonne nuit</button></div>`;
  }
