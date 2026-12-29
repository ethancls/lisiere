# CLAP — Design system

Polish workflow: [unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), CC BY 4.0.

CLAP signifie Collectif pour la Lecture Accessible et Partagée. L’authentification conserve ses textes approuvés et sa mise en page en deux panneaux.

## Direction

- Product: find and contribute neighbourhood book boxes.
- Character: literary, calm, approachable.
- World: books, neighbourhood streets, shared shelves.
- Moments: the original four-book mark and the themed story panel.
- Signature: four books inside the original circular mark.

## Audit and treatment

- Auth controls had unrelated pill and field radii: 8px controls, 12px segmented container with 4px inset.
- Several one-off spaces: use 4px rhythm for form groups and controls.
- Hardcoded dark colours prevented a light theme: shared semantic tokens for surfaces, text, borders, accent and validation.
- Pastel brand colours are not used as text on light surfaces. Use the brown accent in light mode and mint in dark mode.
- Generic login failure mixed credentials and password requirements: separate wrong credentials, signup validation, rate limits and service failure.
- Repeated footer slogan: removed at user request.
- Uppercase tracked copy and greeting headings are retained where previously approved by the user.

## Theme and components

Theme follows the OS until changed, then persists in `lisiere-theme` in local storage and a SameSite=Lax cookie. The server renders the saved theme on the HTML element; critical background colours and an early script prevent a mismatched first paint. The switch is a 44px sun/moon icon button in the account shell. No motion on theme changes.

Phosphor (`phosphor-svelte`, imports directs) fournit les icônes d’interface. Le logo `static/clap-logo.png` est dérivé du PNG original fourni par Marine : le fond beige est transparent, le tracé, les livres et les lettres d’origine sont conservés, ainsi que les bords anticrénelés. Le favicon PNG est une réduction du même visuel.

| Couleur | Usage |
| --- | --- |
| Lavande `#B0BAD9` | Emphase du panneau narratif sombre et monogrammes. |
| Menthe `#9CD9C8` | Accent en mode sombre et monogrammes. |
| Bleu pâle `#ccd5ed` | Points et groupes de boîtes sur la carte CLAP. |
| Marron `#94623a` (`--clap-brown`) | Couleur principale du mode clair : textes hors boutons, liens, focus, contours des champs, boutons et cartes, fond des boutons pleins. |
| Crème `#fffcf8` (`--clap-cream`) | Fond de page en mode clair et texte des boutons pleins. |
| Pêche `#F2B694` | Repères de sélection et de placement, et monogrammes. |
| Bleu pâle `#ccd5ed` (`--nav-pill`) | Fond des pilules du ruban de navigation haut, au repos. |
| Vert `#a8d7ce` (`--nav-pill-active`) | Fond des pilules du ruban au survol et sur la page active. |
| Bleu foncé `#303870` (`--nav-pill-text`) | Texte des pilules du ruban, dans les deux thèmes. |

Exception demandée par Paul pour le ruban de navigation haut (ordinateur et tablette) : ses trois couleurs sont déclarées comme tokens `--nav-pill*` dans `src/app.css`, identiques dans les deux thèmes. Elles ne servent qu’à ce ruban.

Les actions principales utilisent `--action` / `--on-action` : crème sur marron en clair, encre foncée sur menthe en sombre. Les états d’erreur et de réussite gardent leurs couleurs sémantiques et un indicateur textuel ou une icône.

Le panneau narratif occupe environ 55 % de la largeur sur ordinateur. Le titre bleu encre, posé sur un aplat bleu organique inspiré de la présentation, conserve son emphase en Georgia. Le texte occupe sa propre colonne, à côté de l’illustration de Marine ancrée au bord droit. Le WebP transparent conserve les couleurs des livres et laisse apparaître le fond papier chaud en clair ou l’encre lavande en sombre.

Sur mobile, le panneau devient un bandeau compact : le logo et le titre restent visibles, avec un recadrage sur le haut de la bibliothèque. Les champs conservent leur taille de texte de 16 px pour éviter le zoom automatique. Le bouton de thème conserve sa cible de 44 px et son contour de focus.

Tab titles follow `CLAP | Page name`. Connexion and inscription are two pages that share the auth shell and cross-link each other.

## Homepage

Unslop audit: decorative hero, repeated slogans, redundant sidebar and colour-coded result tiles displaced the map. Replace them with a compact command row, one view switch, a map canvas and neutral result rows. Keep the CLAP brand and the semantic accents; preserve all existing data and add-box behavior.

Direction: a neighbourhood atlas, calm and practical. The map is the visual content. The logo appears in the app header; mint points and a peach selection mark distinguish map states. Boîtes, Livres and Favoris share one structure (title and count, toolbar, card grid, states). The header search is the only text search; it opens `/boites?q=` and `/livres?q=`, shown as a removable chip. No marketing copy or decorative panels.

Map uses OpenFreeMap Positron in light mode and Dark in dark mode. On mobile, commands wrap above the map, results sit at the bottom, and the table scrolls horizontally.

### Chargement

La page Boîtes charge 25 cartes à la fois (« Voir plus »), avec tri serveur. Les skeletons utilisent les placeholders Skeleton UI avec une pulsation légère, désactivée par `prefers-reduced-motion`. Les chargements sont annoncés aux lecteurs d’écran. Les erreurs ont une action Réessayer. La carte conserve ses points précédents pendant une mise à jour et groupe les points proches dans une couche GeoJSON. Les limites d'une vue très étendue sont affichées explicitement.

### Skeleton UI

Le skill `skeleton-ui` fourni par l’utilisateur est installé sous `~/.codex/skills/skeleton-ui/SKILL.md`. Les états de chargement utilisent les styled elements officiels `placeholder` et `placeholder-circle` de `@skeletonlabs/skeleton` v5. `LoadingSkeleton.svelte` compose les formes selon le contenu attendu : lignes de lieux, quatre cellules de tableau, compteurs, champ commune et surface de carte. Les formes décoratives sont masquées aux lecteurs d’écran ; une seule annonce est conservée par chargement.

Tailwind v4 et son plugin Vite sont installés sans Preflight. La détection des utilities est limitée au composant de chargement. La palette est reliée aux tokens CLAP ; les interactions Bits UI existantes sont conservées. Le paquet `@skeletonlabs/skeleton-svelte` est disponible pour les nouveaux composants, avec consultation de sa documentation avant utilisation.

## Account header and settings

Le ruban tient sur deux lignes, sur fond `#f6ead4` en clair : en haut le logo et le nom (à partir de 1024 px), la navigation centrée (à partir de 701 px), le thème et le compte ; en bas la recherche centrée et « Ajouter une boîte » à droite. Sous 701 px, la recherche s’ouvre en panneau et la navigation reste en barre basse. Entre 701 et 759 px, en mode visiteur, la navigation passe sur sa propre ligne.

AppHeader is shared by the map and settings. Fixed control sizes and a 164px add button (40px on mobile) prevent hydration shifts. ThemeToggle uses its inline layout during SSR. Search has one group focus ring. The avatar opens a Skeleton Menu with Settings above Sign out. Buttons change icon colour on hover. The account popup is the exception: Settings uses accent text and a light accent background on hover/focus, while Sign out uses negative text and a light negative background.

UserAvatar uses Skeleton Avatar, a monogram from first/last names or the username, and a deterministic colour derived from the user ID. No third-party avatar request.

/parametres includes profile, email and password forms using Skeleton styled elements. The current password is required for email and password changes. Email changes require Resend confirmation before updating the address; already verified addresses also require approval from the old address. Other sessions are revoked on password change.

The explorer counter shows the number of rendered places against the full database total. The API returns totalAll independently of viewport, search and pagination.


## Application polish, November 2026

Direction (unslop by Damir Sokolovsky, CC BY 4.0):
- Product: find and contribute neighbourhood book exchanges.
- Character: calm, practical, bookish.
- World: street maps and shared books.
- Moments: the working map and the approved account story panel.
- Signature: the four-book logo and a distinct selection mark.

Audit: inconsistent control radii in the add dialog; arbitrary modal gaps; uppercase tracked account labels; native page-size picker; padded row numbers; inconsistent number formatting; hidden mobile counter; different popup surface treatments. This is a polish pass within the existing direction. Preserve the approved account copy, typefaces and page structure.

Applied in pass order: spacing on a 4px grid; shared semantic surface and popup tokens; Phosphor control icons; shorter functional profile/search copy; sentence-case account labels and French tabular numbers; visible mobile counts and wrapping pagination; 8px controls, 12px popups and 16px modal corners; map retained as the content visual; explicit 160ms colour/surface transitions with reduced-motion support.

The page-size picker uses the existing Bits UI Select with a portal, keyboard selection, a selected checkmark, collision handling and a controlled 25/50/100 value. Skeleton v5 exposes only a styled native select, so the explicit custom-picker requirement uses Bits primitives and the shared styled-element classes. Server pagination remains unchanged.

Map attribution controls are disabled at the user's explicit request for this personal application.


## Location entry and selection

AddBox now uses Skeleton Dialog and a flex positioner centred in the viewport, with no translation on the content. The previous .dialog class combined Skeleton translate with the app transform, moving the form twice. The new names avoid that collision. The dialog scrolls within the viewport, retains its fields after errors, and has a sticky footer. Desktop uses fields beside the location map; mobile puts the map above the fields.

Commune selection uses Skeleton Combobox, with accent-insensitive name/postcode search and stable database IDs. Its popup stays inside the dialog focus boundary. An arbitrary typed commune cannot be submitted.

LocationPicker accepts a click, a draggable/keyboard-accessible marker or explicit coordinates. Geolocation runs only after the Me localiser button is activated. Denial, timeout and unavailable map states offer the manual alternative. No reverse-geocoding service or location lookup is called automatically. Coordinates are validated on both sides and transformed to EPSG:2154 by PostgreSQL. The action returns the inserted box for immediate selection.

Selected boxes live independently of the viewport result set. A separate peach pin stays visible during requests and outside clustering. Repeated selection triggers framing again. Camera offset uses the actual results-panel rectangle and resets map padding, avoiding accumulated offsets. Mobile replaces the list with the selected detail card until it is closed. The detail card includes address, postcode, commune and department, plus recenter and Google Maps actions.

Google Maps links follow the universal search URL format using encoded GPS coordinates: https://developers.google.com/maps/documentation/urls/get-started .


## Composants du kit (src/lib/components/ui)

Le kit donne une seule famille de contrôles : mêmes hauteurs, mêmes rayons, même anneau de focus, mêmes états (chargement, vide, erreur, désactivé), dans les deux thèmes. Aucune nouvelle couleur hors des deux exceptions demandées par Paul : le marron `#94623a` et les trois `--nav-pill*` du ruban haut. Les composants sont livrés avec des captures clair/sombre à 320, 375, 768, 1024 et 1440 px et sont vérifiés au clavier ; ils ne remplacent pas encore les usages dans les pages (les lots de la vague 2 les adoptent).

| Token | Valeur | Usage |
| --- | --- | --- |
| `--control-h-md` | 40 px | Hauteur des boutons, selects et combobox sur ordinateur. |
| `--control-h-lg` | 44 px | Taille « lg » et taille de tous les contrôles interactifs sous 700 px. |
| `--control-radius` | 8 px | Rayon des éléments de menu et de liste, et des boutons de fermeture. |
| `--shape-radius` / `--shape-line` | 14 px / 2 px | Rayon et contour des boutons, champs, selects, puces et cartes. |
| `--focus-ring` | `2px solid var(--accent)` | Anneau de focus, décalé de 2 px, sur tous les contrôles. |
| `--panel-radius` / `--popover-shadow` | 12 px / ombre douce | Menus flottants, dialog, sheet, toast. |

Règles communes : cibles tactiles ≥ 44 px sur mobile et ≥ 40 px sur ordinateur (les liens dans le texte restent exclus) ; sous 700 px les boutons md passent à 44 px et les champs passent en 16 px pour éviter le zoom automatique ; transitions de couleur de 160 ms, coupées par `prefers-reduced-motion` ; portails avec `collisionPadding: 12` pour que Select et Combobox restent dans l’écran à 320 px.

### Deux styles : plein et contour

| Style | Clair | Sombre (couleurs inchangées) | Exemples |
| --- | --- | --- | --- |
| Plein | fond et contour marron, texte crème | fond menthe, encre foncée | Créer un compte, Filtres, tri des Boîtes, Ajouter une boîte (connecté), validations de formulaire |
| Contour | fond transparent, contour, texte et icône marron | surface, contour gris, texte clair | Voir sur la carte, Se connecter (en-tête), Ajouter une boîte (visiteur), boutons secondaires |

Au survol (pointeur réel, `@media (hover:hover)`), les deux styles s’inversent : un bouton contour se remplit en `--action` avec le texte en `--on-action`, un bouton plein devient transparent avec contour et texte en `--action`. La règle vaut pour Button (`primary`, `secondary`), les liens d’en-tête, le tri plein, Segmented, les puces et bascules de filtre et « Me localiser ». Posé sur la carte, le bouton Filtres garde un fond `--page`. Les variantes `ghost` et `danger`, les champs et les pilules du ruban ne changent pas.

Les champs (recherche, saisie, select, combobox) sont en contour, fond transparent en clair. Les couleurs passent par les tokens `--outline-*`, `--card-*`, `--segment-line`, `--chip-line` et `--selected-*` de `src/app.css`. Les messages d’erreur et de réussite gardent leurs couleurs.

- **Button** — variantes `primary` (plein), `secondary` (contour), `ghost` (transparent), `danger` (négatif) ; tailles `md` 40 px et `lg` 44 px ; mode icône carré via `iconOnly` (ou `IconButton`). Rendu `<button>` ou `<a href>`. Désactivé : opacité 50 %, curseur `not-allowed`.
- **IconButton** — bouton carré avec libellé accessible obligatoire (`aria-label`), mêmes variantes et tailles.
- **Field** — libellé (13 px), aide et erreur (12 px) avec espacement fixe de 8 px et `id` partagé ; l’erreur est annoncée (`role="alert"`) et marque le contrôle `aria-invalid`.
- **TextInput** — champ 44 px, fond `--field`, bordure `--field-border`, rayon `--shape-radius` ; état invalide en `--negative`.
- **Select** — généralisation de PageSizeSelect sur Bits UI : portail, clavier complet (Entrée ouvre, flèches naviguent, Échap ferme), coche sur l’élément choisi, `collisionPadding`. Tailles md/lg.
- **Combobox** — recherche dans une longue liste (communes), filtrage insensible aux accents et à la casse, état « Aucun résultat », flèches + Entrée + Échap, portail borné à l’écran.
- **Segmented** — choix exclusifs courts en `role="radiogroup"` : Tab atteint le groupe, les flèches déplacent et choisissent, Accueil/Fin sautent aux extrémités. Conteneur `--shape-radius`, éléments 10 px.
- **Dialog** — coquille commune : en-tête (titre 24 px Manrope + fermer), corps défilant, pied collant ; rayon 16 px, largeur 560 px ; plein écran sous 700 px ; focus piégé, fermeture par Échap et clic extérieur (désactivables).
- **Sheet** — panneau bas mobile : plein écran en largeur, 85 svh max, rayon supérieur 16 px, poignée, corps défilant, pied collant avec safe-area.
- **Chip** — filtre actif retirable, 40 px (44 sous 700 px), libellé accessible « Retirer le filtre : … ».
- **Toast** — confirmation non bloquante via `toast(message, {action, duration})` de `toast.svelte.ts` et le conteneur `Toast.svelte` ; `role="status"`, action facultative (ex. Annuler), disparition automatique après 5 s par défaut.
- **BookCover** sera fourni par le lot L4.

`npm run check` reste à zéro erreur sur le kit ; les deux avertissements existants (AppHeader, BoxBooks) appartiennent aux lots L6 et L8 qui les traiteront.

