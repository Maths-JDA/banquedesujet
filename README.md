# Annales Terminale Spécialité Mathématiques (2021–2026)

Site statique regroupant **781 exercices** extraits des sujets APMEP de Terminale Générale (2021–2026), segmentés par exercice individuel (PDF dédié), classés par chapitre/notion et par niveau de difficulté.

Le découpage est réalisé aux coordonnées exactes du texte (PyMuPDF) : chaque PDF d'exercice ou de corrigé est rogné à la hauteur réelle de l'énoncé, sans chevauchement ni troncature, y compris lorsque plusieurs exercices partagent une même page. La frontière entre deux exercices est placée à **0,5 pt au-dessus de l'en-tête suivant** : assez près pour inclure la dernière ligne (même quand sa boîte est haute, ex. un numéro de question sur une formule), sans jamais absorber l'en-tête de l'exercice suivant. Deux contrôles automatisés vérifient qu'aucune ligne n'est coupée (`tools/check_cut_lines.py`) et qu'aucun PDF ne contient un numéro d'exercice incohérent (`tools/check_segments.py`).

## Fonctionnalités
- Filtrage par **chapitre / notion**, **difficulté** (`Facile`, `Moyen`, `Difficile`), **année** (`2021`–`2026`) et **recherche par mot-clé**.
- Chaque carte porte un **intitulé rédigé et unique** (thème + contexte), sans titre générique du type « Exercice 1 – 5 points » ni phrase brute extraite du PDF.
- Interface optimisée pour mobile : filtres repliables, cibles tactiles larges, visionneuse plein écran. Deux modes clairement distincts : **mosaïque** (tuiles sur 2 colonnes, bordure haute) et **liste** (lignes compactes pleine largeur, bordure gauche). Le mode actif est mis en évidence dans la barre d'outils ; seuls les badges niveau et corrigé sont affichés, la carte entière est cliquable pour ouvrir le PDF.
- **Corrigés intégrés** pour 423 exercices : bouton « Voir le corrigé » dans la visionneuse, lien direct « Corrigé » sur les cartes, badge « Corrigé » et filtre dédié.
- Visionneuse intégrée affichant **uniquement le PDF de l'exercice sélectionné**.
- Accès direct au sujet complet.

## Régénération des données
1. `python tools/preserve_metadata.py save` — sauvegarde des titres et résumés (avant régénération).
2. `python tools/segment_pdfs.py` — découpage des sujets par exercice (frontières à `-0,5 pt`, sans coupure de ligne).
3. `python tools/preserve_metadata.py restore` — restauration des titres et résumés.
4. `python tools/attach_corriges.py` — découpage et rattachement des corrigés.
5. `python tools/check_segments.py` — contrôle des numéros d'exercice (doit afficher 0 anomalie).
6. `python tools/check_cut_lines.py` — contrôle des lignes coupées (doit afficher 0 anomalie).

`tools/diagnose_segments.py` et `tools/inspect_headers.py` sont des outils de diagnostic ponctuels. `tools/generate_summaries.js`, `tools/apply_curated_titles.py` et `tools/generate_titles.js` restent disponibles comme générations automatiques de secours.

## Publication sur GitHub Pages
1. Créez un dépôt sur GitHub et poussez ce dossier sur la branche `main`.
2. Dans **Settings → Pages**, sélectionnez **Deploy from a branch**, puis `main` et `/ (root)`.
3. Votre site sera en ligne à l'adresse `https://<votre-pseudo>.github.io/<nom-du-depot>/`.
