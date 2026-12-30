# Velvet · Bilan lecture 2026

Site statique, sans dépendance ni compilation.

- `index.html` : structure, textes et navigation.
- `css/style.css` : couleurs, typographies, mise en page et Masonry.
- `js/script.js` : statistiques, graphiques et filtres.
- `data/books.json` : titres, auteurs, pages, notes, formats, couvertures, coups de cœur et lectures en cours.

## Modifier le bilan

Dans `data/books.json`, chaque livre contient un mois (1 à 12), un titre, un auteur,
les pages, une note (`rating`), un format et un booléen `favorite`.
Pour un DNF, la note est `null`, `pages` représente les pages lues, et `total`
le nombre de pages de l'ouvrage. `current` contient les lectures en cours.

Les statistiques quantitatives principales se recalculent à partir du JSON.
Les textes éditoriaux (date du bilan, présentation, méthode, saga favorite et autrice
incontournable) restent à adapter manuellement dans le HTML ou le JS si nécessaire.
Les couvertures restent des liens distants.

## Aperçu local

Ouvrir `index.html` dans le navigateur depuis PhpStorm (serveur intégré), plutôt
que par double-clic dans l'Explorateur Windows : le chargement du JSON nécessite HTTP.
Autre possibilité : lancer `python -m http.server 8000` dans le dossier du projet,
puis ouvrir `http://localhost:8000`.

## Mise à jour du dépôt Git existant

Copier le contenu de cette archive à la racine du dépôt local, remplacer l'ancien
`index.html` et conserver le dossier Git existant. Ajouter les nouveaux fichiers,
faire un commit puis un push. GitHub Pages servira les fichiers sans compilation.
Ne pas ajouter l'export complet de Velvet Library : seules les données de ce bilan
sont nécessaires.

## My Reading Bingo 2026

Le bingo de 25 cases est indépendant : `css/bingo.css`, `js/bingo.js` et
`data/bingo.json`. Les couvertures sont réutilisées depuis `data/books.json`.
Clique sur une case puis sélectionne une lecture. Les livres terminés sont
proposés, sauf la case DNF (livres abandonnés) ; la case 500 pages filtre les
livres de plus de 500 pages. Un livre peut remplir plusieurs cases.

Les choix sont sauvegardés automatiquement dans le stockage local du navigateur.
Pour afficher **le bingo rempli à tous les visiteurs**, clique sur « Exporter mes
choix JSON », remplace `data/bingo.json` par le fichier téléchargé, puis commit
et push. Les choix locaux de chaque navigateur ont priorité sur la version
publiée.

Le bouton « Télécharger l’image » crée un PNG de 1448 × 2048 px. Les images
distantes qui n'autorisent pas l'export Canvas sont remplacées par le titre
du livre : le site affiche un avertissement le cas échéant.
« Imprimer / PDF » permet d'imprimer uniquement le bingo, avec les couvertures
affichées dans le navigateur (activer les graphiques d'arrière-plan si besoin).
