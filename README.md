# TournoiPelote

Application web du tournoi de pelote du collège : paires, poules, matchs aller et retour, classements, phases finales, arbitres et impression.

## Règles du tournoi

- Matchs jusqu'à 15 points, paires en autogestion.
- Paire absente ou ayant oublié son match : forfait d'absence, match clos sur 15-0.
- Les deux paires absentes : double forfait, match clos sur 0-0, aucun point pour les deux.
- Phases finales : les 4 premiers de chaque poule, croisements 1A-4B, 2B-3A, 1B-4A, 2A-3B, puis demi-finales et finale.

## Données

Les données du tournoi vivent dans un fichier de sauvegarde JSON importé/exporté depuis l'application. Ce fichier contient des noms d'élèves : il ne doit jamais être versionné ici. Voir `.gitignore`.
