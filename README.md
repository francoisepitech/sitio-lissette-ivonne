# Portfolio Lissette Ivonne — Actriz & Profesora de Danza

Site vitrine en HTML / CSS / JavaScript simple, sans framework. Style « affiche » rouge et crème
(design system **Lissette Ivonne** sur Claude).

## Voir le site en local

Double-cliquer sur `index.html` suffit (il ouvre `v2/index.html`). Pour un rendu identique au site en ligne (vidéos, Calendly) :

```bash
npx serve .            # puis http://localhost:3000
# ou
python -m http.server 8000
```

Catalogue des composants : `/storybook.html` sur ce même serveur (ne marche pas en double-cliquant).

## Structure

```text
.
├── index.html               # redirige vers v2/ (l'ancienne V1 y est en commentaire)
├── clases-danza.html        # idem, vers v2/clases-danza.html
├── v2/                      # LE SITE
│   ├── index.html           # page principale : affiche, sobre mí, escena, danza, ficha, contacto
│   ├── clases-danza.html    # cours de danse + réservation Calendly
│   └── css/v2.css           # style propre à l'affiche d'accueil
├── storybook.html           # catalogue des composants, outil interne
├── css/site.css             # TOUT le style (couleurs, tailles : variables en haut du fichier)
├── js/contenido.js          # ← à modifier : lien du reel, légendes, ordre des photos
├── js/site.js               # comportements (menu, galeries, visionneuse, vidéos)
├── img/                     # PHOTOS ORIGINALES (on dépose ici, on ne les met pas en ligne)
│   ├── perfil/  teatro/  danza/  videos/
├── media/                   # versions web générées automatiquement (ne pas modifier)
├── tools/optimizar-medios.py
├── CV-ACTRIZ-LISSETTE-IVONNE-2026.pdf
└── _anciennes-versions/     # ancien site et essais (peut être supprimé)
```

## Ajouter des photos ou des vidéos

1. Déposer le fichier original dans le bon dossier de `img/` (`teatro`, `danza`, `perfil`, `videos`).
2. Lancer :
   ```bash
   python tools/optimizar-medios.py
   ```
   (nécessite `pip install pillow`, et `ffmpeg` pour les vidéos)
3. C'est tout : les galeries **Escena** (`img/teatro/`) et **En la pista** (`img/danza/`) se
   remplissent toutes seules. Pour la légende, l'ordre ou masquer une photo : `js/contenido.js`.

Le script crée pour chaque photo 3 tailles WebP (800 / 1600 / 2400 px) : le téléphone charge la
petite, l'écran large la grande. Les vidéos sont converties en MP4 1080p (~8 Mo au lieu de 85 Mo).

### Emplacements prévus

| Emplacement | Fichier à déposer | Cadrage conseillé |
|---|---|---|
| Vidéo de la section Danza | `img/danza/reel danza.mov` (ou .mp4) | 4:5 ou vertical, 10–20 s, boucle sans son |
| Galerie danse | n'importe quelle photo dans `img/danza/` | libre, ≥ 1600 px |
| Galerie théâtre | n'importe quelle photo dans `img/teatro/` | vertical 3:4 pour les 5 premières (accueil), libre ensuite, ≥ 2400 px |
| Trio casting (primer plano / plano medio / cuerpo entero) | remplacer les fichiers dans `v2/index.html`, section `#ficha` | vertical 3:4, même lumière |

Tant qu'une photo manque, un cadre « Foto por venir » s'affiche. Pour ne plus les montrer dans la
galerie danse : `minimo: 0` dans `js/contenido.js`.

**Noms de fichiers** : sujet + numéro, sans accents (`la-cierva-01.jpg`). Noter le photographe
dans `credito` de `js/contenido.js`.

## À compléter

- [ ] Biographie (section « Sobre mí », `v2/index.html`, commentaire `TEXTE À COMPLÉTER`)
- [ ] Email, Instagram, agence (section « Contacto » : remplir les `href=""`, les lignes vides restent cachées)
- [ ] Textes des 3 styles de danse dans `v2/clases-danza.html` (à vérifier)
- [ ] Vidéo de danse (`img/danza/`)
- [ ] Une fois en ligne : remplacer les chemins `og:image` par l'adresse complète du site
  (`https://…/media/perfil/…`) pour que l'aperçu fonctionne sur WhatsApp.

## Mettre en ligne

Envoyer tout le dossier **sauf** `img/`, `tools/`, `storybook.html` et `_anciennes-versions/` (Netlify, GitHub Pages,
OVH…). Le site ne dépend que de Google Fonts et de Calendly.
