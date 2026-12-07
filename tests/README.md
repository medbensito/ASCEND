# Tests d'ASCEND

iPhone simulé dans Chromium (Playwright), pas Safari sur un vrai iPhone.

    cd tests && npm install            # axe-core (audit d'accessibilité)
    (cd .. && python3 -m http.server 8778 &)
    TZ=Europe/Paris node accueil.js     # l'accueil Paysage (édition 37)
    TZ=Europe/Paris node agenda.js      # l'Agenda Paysage (édition 38)
    TZ=Europe/Paris node sommet.js      # un niveau franchi, au sommet (édition 39)
    TZ=Europe/Paris node langage.js     # poser une étape en langage naturel (édition 40)
    TZ=Europe/Paris node recaser.js     # ma journée a dérapé, recaser la suite (édition 42)
    TZ=Europe/Paris node planifier.js   # planifier ma semaine (édition 43)
    TZ=Europe/Paris node asc.js         # l'Ascension (édition 36)
    TZ=Europe/Paris node tour.js        # tous les écrans : erreurs, débordements, accessibilité

Les rangées qui défilent à l'horizontale exprès (`.puces`, `.sem-bandeau`) et ce qui est coupé par un cadre (le panorama) ne comptent pas comme débordements.
