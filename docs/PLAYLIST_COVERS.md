# Thematic playlist covers

Each thematic playlist has its own drawing, an SVG file without any text. The site writes the
title over it, so that it stays translatable. Charter of 22 Dec 2026.

## Files

```
src/assets/covers/
├── art/<identifiant>.svg                   # The 93 drawings, 600 x 600
├── share/<identifiant>.png                 # The 93 link previews, 1200 x 630, French
└── logo_light.png, logo_dark.png           # Logo of the share format

src/app/playlist-cover/
├── playlist-cover.component.ts|html|scss   # The cover (square, share)
├── playlist-cover.artworks.ts              # Colours of each drawing, by identifiant
├── playlist-cover.model.ts                 # Types
├── playlist-cover.utils.ts                 # File addresses, title size, API mapping
├── playlist-cover.catalog.json             # The 93 playlists, for the gallery and the export
└── cover-gallery/                          # /covers: dev-only gallery + export page
scripts/export-covers.mjs                   # PNG export (share, square)
```

## Usage

```html
<app-playlist-cover
  [playlistId]="cover.id"
  [title]="cover.title"
  [label]="cover.label"
  decorative
/>
```

| Input        | Type                  | Default    | Notes                                                     |
| ------------ | --------------------- | ---------- | --------------------------------------------------------- |
| `playlistId` | `string`              | required   | `identifiant` of the API: finds the drawing and colours   |
| `title`      | `string`              | required   | Already in the visitor's language                         |
| `label`      | `string \| null`      | `null`     | Above the title: name of the playlist of an artist        |
| `decorative` | `boolean`             | `false`    | The card already gives the title to screen readers        |
| `untitled`   | `boolean`             | `false`    | The title is written beside the cover: drawing alone      |
| `priority`   | `boolean`             | `false`    | Main cover of a page: loaded at once, the others are lazy |
| `format`     | `'square' \| 'share'` | `'square'` | Share = 1200 × 630                                        |
| `rounded`    | `boolean`             | `true`     | `false` for exported images                               |

Map API data with `thematiqueCover(playlist, lang)`. `famille`, `pictogramme` and `ton` are
still sent by the API but no longer drawn.

## Display rules

- The cover fills the width of its parent; every length is in `cqw`.
- Title: one line up to 17 characters, two beyond. No title under 100 px.
- `untitled` needs the whole text beside the cover. The playlist page and My selection only write
  the name of the playlist there, so the artist of the month keeps its caption: `[untitled]="!cover.label"`.
- Hover brightens the cover by 10 %, press darkens it by 18 %: `cover-lift` and `cover-press`
  (`styling/_showcase.scss`) set `--cover-overlay`. The drawing itself never moves.

## Adding a playlist

1. Drawing: `assets/covers/art/<identifiant>.svg`, 600 × 600, no text, no filter.
2. Colours: one line in `playlist-cover.artworks.ts` (title at least 4.5:1 on the shade).
   A light scene takes a dark title on a light shade, with `light: true`: dark hairline and logo.
3. Title: one row in `playlist-cover.catalog.json`.
4. Share image, with the dev server running (`npm start`):

```bash
npm run covers:export -- --formats share --ids <identifiant>
# CHROME_PATH=/usr/bin/google-chrome to use an installed Chrome
```

Copy `dist/covers/fr/share/<identifiant>.png` to `src/assets/covers/share/`. A unit test fails
when one of these files is missing.

## Replacing an image

Files in `assets/` are cached for 24 hours. Social networks keep link previews much longer:
the address of a share image never changes, so ask them to fetch it again (Facebook Sharing Debugger,
LinkedIn Post Inspector).
