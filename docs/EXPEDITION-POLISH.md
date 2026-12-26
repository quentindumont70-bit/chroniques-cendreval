# Cendreval : adaptation de la finition visuelle v17

Cette branche réunit la refonte graphique Cendreval et une adaptation de la passe
de finition de l'archive Out Binge v17. Les deux versions n'ont pas la même base :
le patch v17 modifie notamment `depth-grade.ts`, `characters.ts` et
`gate-duel.ts`, qui n'existent pas dans cette branche de Cendreval. Ce n'est
donc pas une application à l'identique du patch.

- Étalonnage : préserve la luminance lors de la teinte, désature les ombres,
  comprime les couleurs trop fortes et réduit le tramage. Le moteur de contours
  et de halo déjà intégré à Cendreval reste en place.
- Torches de la vallée : les deux cônes sont remplacés par une seule flamme à
  quatre images, sur une planche partagée. Les positions et la lumière peinte
  au sol sont conservées.
- Étincelles : le pool de 96 points de Cendreval est conservé. Pas de deuxième
  système ajouté ; les petites allocations du pool pendant le combat sont retirées.
- Les bras/Sentinelle spécifiques à la v17 restent propres à cette version :
  aucun remplacement de modèle, d'interface ou de sauvegarde n'est induit par
  l'adaptation. Aucune mesure de performance sur un iPhone physique.
