import { environment } from 'src/environments/environment';
import { PlaylistThematique } from '../models/playlist-thematique.model';
import { COVER_ARTWORKS } from './playlist-cover.artworks';
import { CoverArtwork, PlaylistCoverData } from './playlist-cover.model';

/** Titles up to this length are sized for one line (a wide one may still wrap); longer ones for two. */
const COVER_ONE_LINE_MAX = 17;

/** Keeps the title readable if a playlist goes online before its colours are added. */
const DEFAULT_ARTWORK: CoverArtwork = {
  text: '#fff',
  shade: '#1c1c1c',
  strength: 88,
  panel: '#1c1c1c',
};

export function coverArtwork(id: string): CoverArtwork {
  return COVER_ARTWORKS[id] ?? DEFAULT_ARTWORK;
}

/** Drawing of a playlist, without any text. */
export function coverArtworkUrl(id: string): string {
  return `${environment.URL_ASSETS}assets/covers/art/${id}.svg`;
}

/** French punctuation stays on the line of the word before it. */
export function coverTitle(title: string): string {
  return title.replace(/ (?=[!?:;])/g, '\u00a0');
}

/** Size of the title on a square cover, in percent of its width: the largest that fits. */
export function coverTitleSize(title: string): number {
  if (title.length <= COVER_ONE_LINE_MAX) {
    return Math.min(11.6, 88 / (title.length * 0.51));
  }
  const longestWord = Math.max(...title.split(' ').map(word => word.length));
  const longestLine = Math.max(longestWord, Math.ceil(title.length / 2) + 1);
  return Math.min(11.2, 86 / (longestLine * 0.555));
}

/** Characters of the longer line, once the title is broken in two at the best place. */
function balancedLength(title: string): number {
  const words = title.split(/ |(?<=-)/);
  return Math.min(
    ...words.map((_, i) =>
      Math.max(words.slice(0, i + 1).join(' ').length, words.slice(i + 1).join(' ').length)
    )
  );
}

/** Size of the title on the share format, in percent of its width. */
export function coverShareTitleSize(title: string): number {
  const oneLine = 45 / (title.length * 0.545);
  // A decade (« Années 2000 ») stays on one line, even smaller
  const smallest = /\d$/.test(title) ? 7.3 : 8.6;
  return Math.min(10, oneLine >= smallest ? oneLine : 45 / (balancedLength(title) * 0.545));
}

/**
 * Cover data of a thematic playlist, in the visitor's language.
 * The artist of the month takes the place of the title, which moves above it.
 */
export function thematiqueCover(
  playlist: Pick<PlaylistThematique, 'identifiant' | 'titre' | 'artiste'>,
  lang: string
): PlaylistCoverData {
  const title = lang === 'en' ? playlist.titre.en : playlist.titre.fr;
  return playlist.artiste
    ? { id: playlist.identifiant, title: playlist.artiste, label: title }
    : { id: playlist.identifiant, title };
}

/** Absolute URL of the share image (1200 x 630, French) of a thematic playlist, for og:image. */
export function coverShareUrl(identifiant: string): string {
  return `${environment.URL_BASE}assets/covers/share/${identifiant}.png`;
}
