# Spartiate · Mes séances par exercice

Dans **Carnet de route**, ouvre **Mes séances par exercice**. Les exercices et conditions sont classés par dernière date consignée. La dernière entrée peut être incomplète ou sans validation. Elle reste visible, même si le tableau commence à une date plus ancienne.

Choisis le jour étudié et une référence antérieure. Le tableau affiche la différence entre le jour étudié et la référence. Un tiret indique une valeur absente. La meilleure série du carnet porte sur toute la période disponible à ces conditions.

**Reprendre ces conditions** propose le mouvement, la variante, la charge, le tempo et l’unité dans le formulaire du jour. Le repère daté sous le champ rappelle les séries du jour étudié. Il disparaît si les conditions changent. La saisie des séries et la note restent vides, la case de validation reste décochée. Un brouillon existant demande confirmation. Seul **Ajouter au carnet** enregistre la nouvelle entrée.

## Périmètre des calculs

- La source est le carnet libre v1. Le programme, le mode Repos du guerrier et les autres journaux restent indépendants.
- Le carnet ne fournit ni horaire ni identifiant de séance. Les totaux regroupent les entrées propres d’une journée selon la même clé que les records existants. Exercice, variante, charge, tempo et unité doivent correspondre. Les dates futures sont écartées.
- Deux entrées le même jour peuvent représenter deux séances. Dans ce cas les groupes sont séparés par un point et la comparaison par rang est masquée.
- La charge est un texte libre. Le volume est calculé uniquement pour des répétitions avec une charge positive simple en kg, jusqu’à quatre chiffres entiers et trois décimales. Le calcul utilise les grammes entiers. Aucune conversion des charges composées, du poids de corps, des secondes ou des cycles.
- Le panneau lit les données locales et ne conserve aucune copie. Le coffre de Spartiate continue de sauvegarder le carnet dans son format existant. Les changements d’un autre onglet actualisent la vue et invalident le repère sans effacer le brouillon. Une lecture impossible masque le tableau. La reprise vérifie également la version du carnet avant de remplir le formulaire. Le mécanisme existant de sauvegarde du formulaire reste inchangé.

## Tests avec données fictives

Depuis la racine avec Node et Playwright Python doté de Chromium local sous /usr/bin/chromium, lancer les commandes suivantes.

```sh
node --test tests/spartiate-comparaison.test.mjs tests/spartiate-route-search.test.mjs tests/big-cthu-spartiate-{carnet-reprise,vault,adaptive,progression}.test.mjs
python tests/spartiate-comparaison.py
```

Le scénario navigateur intercepte les ressources localement dans deux contextes temporaires, à 375 et 1280 px. Il couvre la navigation tactile et clavier, la reprise et son annulation, le stockage inchangé, la concurrence et le carnet illisible. Il ne valide pas Safari sur appareil physique.
