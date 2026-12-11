import {
  CoverFamily,
  CoverFamilyApi,
  CoverFamilyPalette,
  CoverMotif,
  CoverRole,
  CoverTone,
  CoverVisual,
  Pictogram,
  PlaylistCoverApi,
  PlaylistCoverData,
} from './playlist-cover.model';
import { PICTOGRAMS } from './playlist-cover.pictograms';
import { environment } from 'src/environments/environment';
import { PlaylistThematique } from '../models/playlist-thematique.model';

/** Family order, identical to the filters of the playlists page. */
export const COVER_FAMILY_ORDER: readonly CoverFamily[] = [
  'genres',
  'eras',
  'moods',
  'activities',
  'moments',
  'artists',
];

/** Validated palettes: three background tones, one accent, one deep shade per family. */
export const COVER_FAMILIES: Readonly<Record<CoverFamily, CoverFamilyPalette>> = {
  genres: { tones: ['#1D4E89', '#163D6E', '#275DA0'], accent: '#9FCBFF', deep: '#0E2A4D' },
  eras: { tones: ['#A8480A', '#863705', '#B0500F'], accent: '#FFD166', deep: '#5C2603' },
  moods: { tones: ['#4B3B8F', '#382A6E', '#5C49A8'], accent: '#F4A6C0', deep: '#251A4F' },
  activities: { tones: ['#1B6E3C', '#13532D', '#217A45'], accent: '#B7E4A8', deep: '#0B3620' },
  moments: { tones: ['#9B1C2E', '#7A1526', '#B02A3C'], accent: '#F2C84B', deep: '#5E0F1B' },
  artists: { tones: ['#2C2C2C', '#1C1C1C', '#3D3D3D'], accent: '#FC7E12', deep: '#0E0E0E' },
};

/** Titles up to this length use the large size; longer ones (max 24) the medium size. */
export const COVER_LARGE_TITLE_MAX = 14;

const MOTIFS: readonly CoverMotif[] = ['sun', 'rings', 'slope', 'stripes', 'crescent', 'dots'];

const FAMILY_FROM_API: Readonly<Record<CoverFamilyApi, CoverFamily>> = {
  genres: 'genres',
  epoques: 'eras',
  humeurs: 'moods',
  activites: 'activities',
  moments: 'moments',
  artistes: 'artists',
};

/** Small stable hash, used only when the API gives no tone. */
export function stableHash(value: string): number {
  let hash = 7;
  for (const char of value) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 9973;
  }
  return hash;
}

/** Tone given by the catalogue, or a stable fallback derived from the title. */
export function coverTone(title: string, tone?: CoverTone | null): CoverTone {
  if (tone === 0 || tone === 1 || tone === 2) {
    return tone;
  }
  return (stableHash(title) % 3) as CoverTone;
}

/** Background colour of a cover. */
export function coverBackground(family: CoverFamily, tone: CoverTone): string {
  return COVER_FAMILIES[family].tones[tone];
}

/** Large titles up to 14 characters, medium beyond (rule 5 of the catalogue). */
export function coverTitleSize(title: string): 'large' | 'medium' {
  return title.trim().length <= COVER_LARGE_TITLE_MAX ? 'large' : 'medium';
}

/** Length of the longest word: the title size is capped so that this word never breaks. */
export function coverLongestWord(title: string): number {
  return Math.max(1, ...title.split(/\s+/).map(word => word.length));
}

/** Pictogram drawn for a key, or null when the key is unknown or empty. */
export function findPictogram(key?: string | null): Pictogram | null {
  if (!key) {
    return null;
  }
  return (PICTOGRAMS as Readonly<Record<string, Pictogram>>)[key] ?? null;
}

/** Photo first when provided, then the pictogram, then the fallback motif. */
export function coverVisual(data: Pick<PlaylistCoverData, 'pictogram' | 'imageUrl'>): CoverVisual {
  if (data.imageUrl) {
    return 'photo';
  }
  return findPictogram(data.pictogram) ? 'pictogram' : 'motif';
}

/** Fallback motif, stable for a given title. */
export function coverMotif(title: string): CoverMotif {
  return MOTIFS[stableHash(title) % MOTIFS.length];
}

/** CSS classes painting a pictogram shape (`fill-accent stroke-deep`), styled by the component. */
export function shapeClasses(fill: CoverRole, stroke?: CoverRole): string {
  return stroke ? `fill-${fill} stroke-${stroke}` : `fill-${fill}`;
}

/** Maps the API fields (snake_case, French slugs) to the cover data, in the visitor's language. */
export function toPlaylistCoverData(api: PlaylistCoverApi, lang = 'fr'): PlaylistCoverData {
  const tone = api.ton === 0 || api.ton === 1 || api.ton === 2 ? api.ton : null;
  return {
    title: lang === 'en' && api.titre_en ? api.titre_en : api.titre,
    family: FAMILY_FROM_API[api.famille] ?? 'genres',
    pictogram: api.pictogramme ?? null,
    tone,
    imageUrl: api.url_photo ?? null,
  };
}

/**
 * Cover data of a thematic playlist from json/explore (titles in both languages), in the visitor's language.
 * The artist of the month takes the place of the title, which moves above it.
 */
export function thematiqueCover(
  playlist: Pick<PlaylistThematique, 'titre' | 'famille' | 'pictogramme' | 'ton' | 'artiste'>,
  lang: string
): PlaylistCoverData {
  const cover = toPlaylistCoverData(
    {
      titre: playlist.titre.fr,
      titre_en: playlist.titre.en,
      famille: playlist.famille as CoverFamilyApi,
      pictogramme: playlist.pictogramme,
      ton: playlist.ton,
    },
    lang
  );
  return playlist.artiste ? { ...cover, title: playlist.artiste, label: cover.title } : cover;
}

/** Absolute URL of the exported share image (1200 x 630, French) of a thematic playlist, for og:image. */
export function coverShareUrl(identifiant: string): string {
  return `${environment.URL_BASE}assets/covers/share/${identifiant}.png`;
}
