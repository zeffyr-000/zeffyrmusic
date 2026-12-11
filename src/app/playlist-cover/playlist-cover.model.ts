/** Editorial family of a thematic playlist; drives the cover colours. */
export type CoverFamily = 'genres' | 'eras' | 'moods' | 'activities' | 'moments' | 'artists';

/** Square for the site and app, share for link previews (og:image). */
export type CoverFormat = 'square' | 'share';

/** One of the three background tones of a family. */
export type CoverTone = 0 | 1 | 2;

/** Colour role of a pictogram shape, resolved against the family palette. */
export type CoverRole = 'accent' | 'light' | 'deep' | 'background' | 'none';

/** Fallback pattern drawn when a playlist has neither pictogram nor photo. */
export type CoverMotif = 'sun' | 'rings' | 'slope' | 'stripes' | 'crescent' | 'dots';

/** Image layer actually drawn by the cover. */
export type CoverVisual = 'pictogram' | 'photo' | 'motif';

export interface PictogramShape {
  readonly d: string;
  readonly fill: CoverRole;
  readonly stroke?: CoverRole;
  readonly strokeWidth?: number;
}

export interface Pictogram {
  /** French name, as written in the catalogue sheet. */
  readonly name: string;
  /** Optional SVG transform applied to all shapes (100 x 100 grid). */
  readonly transform?: string;
  readonly shapes: readonly PictogramShape[];
}

export interface CoverFamilyPalette {
  /** Three background tones, alternated along a row. */
  readonly tones: readonly [string, string, string];
  readonly accent: string;
  readonly deep: string;
}

/** Everything the cover needs, as delivered by the API for a thematic playlist. */
export interface PlaylistCoverData {
  readonly title: string;
  /** Replaces the family name above the title */
  readonly label?: string | null;
  readonly family: CoverFamily;
  readonly pictogram?: string | null;
  readonly tone?: CoverTone | null;
  readonly imageUrl?: string | null;
}

/** Family slug as stored by the backend (French, like the catalogue sheet). */
export type CoverFamilyApi =
  'genres' | 'epoques' | 'humeurs' | 'activites' | 'moments' | 'artistes';

/** API shape (snake_case) of the cover fields of a thematic playlist. */
export interface PlaylistCoverApi {
  readonly titre: string;
  /** English title, when the API serves both languages. */
  readonly titre_en?: string | null;
  readonly famille: CoverFamilyApi;
  readonly pictogramme?: string | null;
  readonly ton?: number | null;
  readonly url_photo?: string | null;
}

/** One row of the thematic playlists catalogue, as served by the API. */
export interface CatalogPlaylistApi extends PlaylistCoverApi {
  readonly id: string;
}
