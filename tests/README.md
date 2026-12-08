# Tests d'ARISE

iPhone simulé dans Chromium (Playwright), pas Safari sur un vrai iPhone.

    cd tests && npm install            # axe-core (audit d'accessibilité)
    (cd .. && python3 -m http.server 8778 &)
    node parcours.js                   # une journée complète, sur l'iPhone Air (420 × 912) et en 390 × 844
    node audit.js                      # la nuit, le focus, le petit écran, le grand texte, les animations réduites

Chaque écran est vérifié : rien ne déborde, l'audit d'accessibilité passe, aucune erreur. Les captures vont dans `tests/captures/`.
