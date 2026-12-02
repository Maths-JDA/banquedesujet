# Design System & Spécifications UI

## 1. Palette Chromatique

### Surfaces & Arrière-plans
* **Fond principal de page :** `#FAF6EE` (Crème chaud)
* **Surface élevée (Cartes, Tableaux) :** `#FFFFFF` (Blanc pur)
* **Surface secondaire (Encarts, Fonds subtils) :** `#F4EFE6` (Beige sable)
* **Surface inversée (Blocs à fort contraste) :** `#231915` (Brun très sombre)

### Typographie & Bordures
* **Texte principal :** `#221C18` (Encre brun-noir)
* **Texte secondaire / Métadonnées :** `#6E655F` (Gris taupe)
* **Texte inversé :** `#FAF6EE` (Crème chaud)
* **Bordure légère (Grilles, Diviseurs) :** `#E2D9C8`
* **Bordure moyenne (Axes, Repères) :** `#C4B9A8`

### Couleurs d'Accentuation
* **Accent 1 (Terracotta) :** `#B85A3A` | *Fond associé :* `#F5E6E0`
* **Accent 2 (Ocre) :** `#C4933F` | *Fond associé :* `#F7EFE1`
* **Accent 3 (Vert Sauge) :** `#5D7052` | *Fond associé :* `#EBF0E8`

---

## 2. Typographie

### Familles de Polices
* **Serif (Titres, Corps de texte, Citations) :** `'Lora'`, `'Newsreader'`, `Georgia`, `serif`
* **Sans-Serif (Navigation, Étiquettes) :** `'Inter'`, `sans-serif`
* **Monospace (Données tabulaires, Repères temporels) :** `'JetBrains Mono'`, `monospace`

### Échelle & Graisses
* **Titre H1 :** `2.5rem` (`40px`) | Graisse : `700` | Interligne : `1.15` | Tracking : `-0.02em`
* **Titre H2 :** `1.5rem` (`24px`) | Graisse : `700` | Interligne : `1.25` | Tracking : `-0.01em`
* **Titre H3 :** `1.125rem` (`18px`) | Graisse : `600` | Interligne : `1.35`
* **Corps de texte :** `1rem` (`16px`) | Graisse : `400` | Interligne : `1.65`
* **Citation / Exergue :** `1.125rem` (`18px`) | Style : `italic` | Interligne : `1.6`
* **Sur-titre / Badge (Uppercase) :** `0.75rem` (`12px`) | Graisse : `500` | Interligne : `1.2` | Tracking : `0.12em`
* **Méta-données / Légendes :** `0.8125rem` (`13px`) | Graisse : `400` | Interligne : `1.4`

---

## 3. Espacements, Grille & Mise en Page (Layout)

### Grille & Conteneurs
* **Largeur maximale du conteneur de lecture :** `780px` (ou `68ch`)
* **Largeur maximale de la grille globale :** `1140px`
* **Marges latérales de page (Mobile) :** `20px` (`1.25rem`)
* **Marges latérales de page (Desktop) :** `48px` (`3rem`)
* **Gouttière de grille (Gap) :** `24px` (`1.5rem`) sur desktop, `16px` (`1rem`) sur mobile

### Échelle de Paddings & Marges
* **Très petit (`xs`) :** `4px` (`0.25rem`) — *Espacement interne des badges, puces*
* **Petit (`sm`) :** `8px` (`0.5rem`) — *Marge sous les sur-titres, espacement entre éléments liés*
* **Moyen (`md`) :** `16px` (`1rem`) — *Padding interne des petits encarts, marge entre paragraphes*
* **Standard (`lg`) :** `24px` (`1.5rem`) — *Padding interne des cartes, cellules de tableaux*
* **Grand (`xl`) :** `32px` (`2rem`) — *Padding des blocs de citation, marge entre sous-sections*
* **Très grand (`2xl`) :** `48px` (`3rem`) — *Séparation entre grandes sections*

---

## 4. Bordures, Rayons & Élévation

### Rayons de Bordure (Border Radius)
* **Badges & Petits éléments :** `4px`
* **Cartes, Encarts & Conteneurs :** `6px`
* **Éléments circulaires (Nœuds, Puces) :** `50%`

### Épaisseurs de Bordures
* **Diviseurs & Contours standards :** `1px solid #E2D9C8`
* **Contours marqués & Nœuds :** `2px solid`
* **Bordures d'accentuation (Haut de carte ou Gauche d'encart) :** `4px solid`
* **Séparateurs poreux / Schémas :** `1.5px dashed`

### Ombres (Elevation)
* **Style plat (Flat / Éditorial) :** `box-shadow: none` par défaut. La hiérarchie visuelle est gérée uniquement par les contrastes de fond et les bordures de `1px`.
* **Survol interactif léger (Optionnel) :** `0 4px 12px rgba(34, 28, 24, 0.04)`

---

## 5. Spécifications des Composants Types

* **Carte Standard :**
  * `background`: `#FFFFFF`
  * `border`: `1px solid #E2D9C8`
  * `border-top`: `4px solid [Couleur d'accent]`
  * `border-radius`: `6px`
  * `padding`: `24px`

* **Encart de Synthèse :**
  * `background`: `#F4EFE6`
  * `border-left`: `4px solid #221C18`
  * `border-radius`: `0 6px 6px 0`
  * `padding`: `20px 24px`

* **Bloc de Citation :**
  * `border-top`: `1px solid #E2D9C8`
  * `border-bottom`: `1px solid #E2D9C8`
  * `padding`: `24px 0`
  * `margin`: `32px 0`

* **Tableau de Données :**
  * `border`: `1px solid #E2D9C8`
  * `border-radius`: `6px`
  * `padding` (cellules `th`/`td`) : `14px 20px`
  * `border-bottom` (lignes) : `1px solid #E2D9C8`

---

## 6. Variables CSS (Tokens)

```css
:root {
  /* Palette - Fonds */
  --color-bg-page: #FAF6EE;
  --color-bg-surface: #FFFFFF;
  --color-bg-subtle: #F4EFE6;
  --color-bg-inverse: #231915;

  /* Palette - Textes */
  --color-text-main: #221C18;
  --color-text-muted: #6E655F;
  --color-text-inverse: #FAF6EE;

  /* Palette - Bordures */
  --color-border-subtle: #E2D9C8;
  --color-border-strong: #C4B9A8;

  /* Palette - Accents */
  --color-accent-1: #B85A3A;
  --color-accent-1-bg: #F5E6E0;
  --color-accent-2: #C4933F;
  --color-accent-2-bg: #F7EFE1;
  --color-accent-3: #5D7052;
  --color-accent-3-bg: #EBF0E8;

  /* Typographie */
  --font-serif: 'Lora', Georgia, serif;
  --font-sans: 'Inter', -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;

  /* Espacements */
  --space-xs: 0.25rem;  /* 4px */
  --space-sm: 0.5rem;   /* 8px */
  --space-md: 1rem;     /* 16px */
  --space-lg: 1.5rem;   /* 24px */
  --space-xl: 2rem;     /* 32px */
  --space-2xl: 3rem;    /* 48px */

  /* Rayons & Dimensions */
  --radius-sm: 4px;
  --radius-md: 6px;
  --border-thin: 1px;
  --border-thick: 4px;
  --container-reading: 780px;
  --container-max: 1140px;
}
```