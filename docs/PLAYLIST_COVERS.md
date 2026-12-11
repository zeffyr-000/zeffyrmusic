# Thematic playlist covers

Covers of the thematic playlists are drawn by the site, not stored as images.
`PlaylistCoverComponent` (`app-playlist-cover`) renders them from four catalogue fields:
title, family, pictogram and tone. The charter was validated by the board on 4 Dec 2026.

## Files

```
src/app/playlist-cover/
├── playlist-cover.component.ts|html|scss   # The cover (square, share)
├── playlist-cover.model.ts                 # Types + API shape (snake_case, French slugs)
├── playlist-cover.utils.ts                 # Palettes, tone, title size, API mapping
├── playlist-cover.pictograms.ts            # 93 pictograms (generated, do not edit by hand)
├── playlist-cover.catalog.json             # The 93 playlists (seed data, API shape)
└── cover-gallery/                          # /covers: dev-only gallery + export page
scripts/export-covers.mjs                   # PNG export (share, square)
```

## Usage

```html
<app-playlist-cover
  [title]="cover.title"
  [family]="cover.family"
  [pictogram]="cover.pictogram"
  [tone]="cover.tone"
  decorative
/>
```

| Input        | Type                  | Default    | Notes                                         |
| ------------ | --------------------- | ---------- | --------------------------------------------- |
| `title`      | `string`              | required   | Already in the visitor's language, ≤ 24 chars |
| `family`     | `CoverFamily`         | required   | `genres`, `eras`, `moods`, `activities`, …    |
| `pictogram`  | `string \| null`      | `null`     | Key from `PICTOGRAMS`; unknown → motif        |
| `tone`       | `0 \| 1 \| 2 \| null` | `null`     | `null` → stable tone derived from the title   |
| `imageUrl`   | `string \| null`      | `null`     | Photo, recoloured in the family tone          |
| `format`     | `'square' \| 'share'` | `'square'` | Share = 1200 × 630                            |
| `decorative` | `boolean`             | `false`    | Set it when the title is written next to it   |
| `untitled`   | `boolean`             | `false`    | Featured playlist of the home page only       |
| `label`      | `string \| null`      | `null`     | Replaces the family name: artist of the month |
| `rounded`    | `boolean`             | `true`     | `false` for exported images                   |

Map API data with `toPlaylistCoverData(api, lang)`.

## Sizing

The cover fills the width of its parent (`container-type: inline-size`); every length is in
`cqw`. Give the host a width (grid column, `style.width.px`) and the content adapts:

- 160 px and more: family + title (two title sizes: ≤ 14 characters large, longer medium);
- 100–159 px: title only, one size;
- under 100 px: pictogram and signature only.

Titles never break inside a word: the size is capped by the longest word (`--cover-longest`).

## Images for sharing

`og_image` must point to the share PNG. With the dev server running (`npm start`):

```bash
npm run covers:export -- --formats share --ids annees-80,disco
# CHROME_PATH=/usr/bin/google-chrome to use an installed Chrome
```

Files land in `dist/covers/<lang>/<format>/<id>.png`. Re-export when a title, family,
pictogram or tone changes.

## Adding a pictogram

Draw it on the 100 × 100 grid, up to 8 shapes, with the roles `accent`, `light`, `deep`,
`background`, `none`; add it to `PICTOGRAMS` under a kebab-case key; check it on `/covers`
at 200 px and 44 px.
