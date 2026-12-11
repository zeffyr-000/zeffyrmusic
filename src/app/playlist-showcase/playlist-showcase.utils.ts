import { LocalizedText, PlaylistThematiqueCard } from '../models/playlist-thematique.model';
import { PlaylistCoverData } from '../playlist-cover/playlist-cover.model';
import { thematiqueCover } from '../playlist-cover/playlist-cover.utils';

/** Thematic playlist ready to display in the active language */
export interface ShowcaseCard {
  readonly id: string;
  /** Written next to the cover; the cover itself shows the artist of the month instead */
  readonly title: string;
  readonly cover: PlaylistCoverData;
  readonly tagline: string;
}

/** A playlist updated in the last UPDATED_DAYS days is marked as such, on Explore and on its own page */
const UPDATED_DAYS = 7;

/** True when the date (Unix seconds, 0 when unset) is less than UPDATED_DAYS days old */
export function isRecent(timestamp: number): boolean {
  return timestamp > 0 && Date.now() / 1000 - timestamp < UPDATED_DAYS * 86400;
}

export function localized(value: LocalizedText, lang: string): string {
  return lang === 'en' ? value.en : value.fr;
}

export function showcaseCard(playlist: PlaylistThematiqueCard, lang: string): ShowcaseCard {
  const title = localized(playlist.titre, lang);
  const colon = lang === 'fr' ? '\u00a0: ' : ': ';
  return {
    id: playlist.identifiant,
    title: playlist.artiste ? title + colon + playlist.artiste : title,
    cover: thematiqueCover(playlist, lang),
    tagline: localized(playlist.accroche, lang),
  };
}
