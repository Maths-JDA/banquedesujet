# Annales Terminale Spécialité Mathématiques (2021–2026)

Site statique regroupant **781 exercices** extraits des sujets APMEP de Terminale Générale (2021–2026), segmentés par exercice individuel (PDF dédié), classés par chapitre/notion et par niveau de difficulté.

Le découpage est réalisé aux coordonnées exactes du texte (PyMuPDF) : chaque PDF d'exercice ou de corrigé est rogné à la hauteur réelle de l'énoncé, sans chevauchement ni troncature, y compris lorsque plusieurs exercices partagent une même page.

## Fonctionnalités
- Filtrage par **chapitre / notion**, **difficulté** (`Facile`, `Moyen`, `Difficile`), **année** (`2021`–`2026`) et **recherche par mot-clé**.
- Chaque carte porte un **intitulé rédigé et unique** (thème + contexte), sans titre générique du type « Exercice 1 – 5 points » ni phrase brute extraite du PDF.
- Interface optimisée pour mobile : filtres repliables, cibles tactiles larges, cartes en une colonne, visionneuse plein écran.
- **Corrigés intégrés** pour 423 exercices : bouton « Voir le corrigé » dans la visionneuse, lien direct « Corrigé » sur les cartes, badge « Corrigé » et filtre dédié.
- Visionneuse intégrée affichant **uniquement le PDF de l'exercice sélectionné**.
- Accès direct au sujet complet.

## Régénération des données
1. `python tools/segment_pdfs.py` — découpage des sujets par exercice.
2. `node tools/generate_summaries.js` — résumés par notions.
3. `python tools/apply_curated_titles.py` — intitulés rédigés (`tools/titles_batch_*.txt`). `node tools/generate_titles.js` reste disponible comme génération automatique de secours.
4. `node tools/download_corriges.js` — téléchargement des corrigés APMEP (si nécessaire).
5. `python tools/attach_corriges.py` — découpage et rattachement des corrigés.
6. `python tools/check_segments.py` — contrôle des PDF générés.

## Publication sur GitHub Pages
1. Créez un dépôt sur GitHub et poussez ce dossier sur la branche `main`.
2. Dans **Settings → Pages**, sélectionnez **Deploy from a branch**, puis `main` et `/ (root)`.
3. Votre site sera en ligne à l'adresse `https://<votre-pseudo>.github.io/<nom-du-depot>/`.
