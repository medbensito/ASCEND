# ARISE

J'ouvre l'app, elle me dit quoi faire. Une seule chose.

ARISE remplace ASCEND (éditions 1 à 47). C'est l'app de Mehdi pour démarrer ce qui compte, tenir face aux envies et repartir
sans honte après un écart. Pensée pour l'iPhone : une app web à installer sur l'écran d'accueil depuis Safari
(Partager › Sur l'écran d'accueil). Les données restent sur l'appareil ; ARISE repart de zéro, rien n'est repris d'ASCEND.

- Adresse : https://medbensito.github.io/ascend/
- Construction : `sh build.sh` assemble `src/page.html`, `src/css/*.css` et `src/js/*.js` en un seul `index.html`.
- Hors ligne : `sw.js` (changer le nom du cache `arise-N` à chaque version).
- Rappels et sauvegarde automatique chiffrée : le service Cloudflare de Guts (dépôt `medbensito/guts`, dossier `rappels/`),
  dont l'adresse est dans `rappels.json`.
- Verrou Face ID : une clé d'accès (WebAuthn) propre à ARISE ; ses réglages restent sur l'appareil (`arise-verrou`).
- Police : Schibsted Grotesk (licence SIL OFL, dans `polices/`).

## Les moments (édition 1)
- **Le matin** : 3 à 5 choses, chacune avec un premier pas de 2 minutes ; l'énergie en un toucher.
- **Maintenant** : une seule carte. « Je m'y mets » ouvre le minuteur ; « Trop dur » rend le premier pas plus petit ;
  « Pas d'énergie » passe en version mini ; « Plus tard » passe à la suite. SOS toujours sous le pouce.
- **SOS** : ce qui se passe, l'envie de 1 à 10, 90 secondes pour laisser passer la vague, le plan préparé, « J'ai tenu » ou « J'ai craqué ».
- **Après un écart** : trois questions, aucun reproche. Le compteur de jours repart, les victoires restent.
- **Le soir** : ce qui a été fait, demain ou laisser partir, la première chose de demain, le téléphone hors de la chambre.
  Après l'heure du coucher (ou « Bonne nuit »), l'app devient sombre : SOS et Bonne nuit seulement.
- **Suivi** : jours sans PMO, victoires, meilleure série, ce mois-ci ; les plans (« si… alors… », l'ennui) et les réglages.

À venir : Mon cap (90 jours, 3 engagements, le parking) et Le dimanche (avec son rappel).

## L'ordre de la journée
Ce qui a une heure passe devant 30 minutes avant son heure. Sinon, la plus importante d'abord (l'ordre du matin) ;
quand l'énergie est basse, les choses qui ont une version mini d'abord. « Plus tard » renvoie une chose après les autres.
La journée d'ARISE change à 4 h du matin.
