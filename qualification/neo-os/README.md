# Recette du bilan fictif NÉO OS

`node check.mjs` vérifie la projection et le contrat de relecture. Le module envoie trois valeurs fictives (calories, protéines, pas), au moyen d’une fonction `writeMilestone` fournie par la passerelle Spark. Un identifiant stable par date garantit le rejeu de la même fixture. Le test d’intégration de développement a transmis puis relu la fixture dans l’émulateur officiel Firestore, avec compteur égal à un après rejeu.

Cette branche ajoute un module de recette autonome. L’interface actuelle, la sauvegarde locale et le bilan de production ne l’appellent pas. Prochaine vérification : relier ce module à un écran de recette authentifié PC/iPhone. Le schéma actuel des jalons immuables convient aux fixtures, et le traitement des corrections de bilans réels devra être défini avant automatisation.
