# Tests d'ASCEND

iPhone simulé dans Chromium (Playwright), pas Safari sur un vrai iPhone.

    cd tests && npm install            # axe-core (audit d'accessibilité)
    (cd .. && python3 -m http.server 8778 &)
    TZ=Europe/Paris node asc.js         # l'Ascension (édition 36)
    TZ=Europe/Paris node tour.js        # tous les écrans : erreurs, débordements, accessibilité

Note : `tour.js` signale à 320 px les rangées de puces et d'anneaux qui défilent à l'horizontale exprès (`.puces`, `.sem-bandeau`).
