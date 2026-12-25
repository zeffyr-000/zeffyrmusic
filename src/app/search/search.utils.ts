import { PlaylistThematiqueCard } from '../models/playlist-thematique.model';
import {
  Album,
  SearchAlbumAnswer,
  SearchAnswer,
  SearchArtist,
  SearchArtistAnswer,
  SearchFilter,
  SearchPlaylistAnswer,
  SearchResultType,
  SearchSection,
  SearchTrack,
  SearchTrackAnswer,
} from '../models/search.model';
import { Video } from '../models/video.model';
import { ToMMSSPipe } from '../pipes/to-mmss.pipe';
import { PlaylistCoverData } from '../playlist-cover/playlist-cover.model';
import { coverArtwork } from '../playlist-cover/playlist-cover.utils';
import { showcaseCard } from '../playlist-showcase/playlist-showcase.utils';

/** Text to translate, with its parameters */
export interface TranslatedText {
  readonly key: string;
  readonly params?: Record<string, string | number>;
}

/** Part of a line, written as is when it has no key */
export interface AnswerDetail extends Partial<TranslatedText> {
  readonly text?: string;
}

export interface SearchLink {
  /** Empty: the search page itself, with another filter */
  readonly commands: readonly string[];
  readonly queryParams?: { type: SearchFilter };
  readonly label: TranslatedText;
}

/** Album or artist of a grid */
export interface SearchCard {
  readonly id: string;
  readonly url: string;
  readonly image: string;
  readonly title: string;
  readonly detail: string;
  readonly round: boolean;
}

/** Short list beside a single answer: tracks of the queue it plays, or close playlists */
export interface AnswerSide {
  readonly title: TranslatedText;
  readonly tracks: readonly SearchTrack[];
  /** Position of the first track in the queue */
  readonly offset: number;
  readonly numbered: boolean;
  readonly playlists: readonly PlaylistThematiqueCard[];
}

/** Answer ready to display in the active language */
export interface AnswerView {
  readonly type: SearchResultType;
  readonly title: string;
  readonly details: readonly AnswerDetail[];
  /** Empty when the cover is drawn */
  readonly image: string;
  readonly round: boolean;
  readonly cover: PlaylistCoverData | null;
  /** Colour of the panel */
  readonly tint: string;
  readonly link: SearchLink | null;
  readonly side: AnswerSide | null;
  /** Page of the queue once played; empty for tracks from several albums */
  readonly playlistId: string;
  readonly thematique: string | null;
}

const SIDE_TRACKS = 4;
/** As high as the panel of the answer, like the home page */
const SIDE_PLAYLISTS = 2;

const ANSWER_TYPES: Record<SearchAnswer['type'], SearchResultType> = {
  artiste: 'artist',
  morceau: 'track',
  album: 'album',
  playlist: 'playlist',
};

export const artistImage = (idDeezer: string | number) =>
  `https://api.deezer.com/artist/${idDeezer}/image?size=big`;

export const videoImage = (key: string) => `https://img.youtube.com/vi/${key}/mqdefault.jpg`;

/** Cover of its album, or image of its video; without a track, empty for the default image */
export const trackImage = (track: Pick<SearchTrack, 'key' | 'url_image'> | undefined) =>
  track ? (track.url_image ?? videoImage(track.key)) : '';

/** Some old album covers no longer exist */
export function showVideoImage(event: Event, key: string): void {
  const image = event.target as HTMLImageElement;
  const fallback = videoImage(key);
  if (image.src !== fallback) {
    image.src = fallback;
  }
}

/** The player only reads what the search returns */
export const asVideos = (tracks: readonly SearchTrack[]) => tracks as Video[];

export const albumCard = (album: Album, withArtist: boolean): SearchCard => ({
  id: album.id_playlist,
  url: '/playlist/' + album.id_playlist,
  image: album.url_image,
  title: album.titre,
  detail: [withArtist ? album.artiste : '', album.year_release ?? ''].filter(Boolean).join(' · '),
  round: false,
});

export const artistCard = (artist: SearchArtist): SearchCard => ({
  id: artist.id_artiste,
  url: '/artist/' + artist.id_artiste,
  image: artistImage(artist.id_artiste_deezer),
  title: artist.artiste,
  detail: '',
  round: true,
});

const artistLink = (id: string): SearchLink => ({
  commands: ['/artist', id],
  label: { key: 'search_view_artist' },
});

const albumLink = (id: string): SearchLink => ({
  commands: ['/playlist', id],
  label: { key: 'search_view_album' },
});

const filterLink = (type: SearchFilter, key: string): SearchLink => ({
  commands: [],
  queryParams: { type },
  label: { key },
});

const tracksSide = (
  key: string,
  tracks: readonly SearchTrack[],
  side: Partial<AnswerSide> = {}
): AnswerSide => {
  const offset = side.offset ?? 0;
  return {
    title: { key },
    offset,
    numbered: false,
    playlists: [],
    ...side,
    tracks: tracks.slice(offset, offset + SIDE_TRACKS),
  };
};

const count = (key: string, value: number): TranslatedText => ({ key, params: { count: value } });

const texts = (...values: (string | number | null)[]): AnswerDetail[] =>
  values.filter(Boolean).map(value => ({ text: String(value) }));

type PartialView = Omit<AnswerView, 'type' | 'cover' | 'tint' | 'thematique' | 'playlistId'> &
  Partial<AnswerView>;

function artistView(answer: SearchArtistAnswer): PartialView {
  const hasPage = answer.id_artiste !== null;
  return {
    title: answer.nom,
    details:
      answer.nb_albums > 0 || hasPage
        ? [count('search_count_albums', answer.nb_albums)]
        : [count('search_count_tracks', answer.nb_morceaux ?? answer.morceaux.length)],
    image: hasPage
      ? artistImage(answer.id_artiste_deezer ?? '')
      : (answer.url_image ?? trackImage(answer.morceaux[0])),
    round: hasPage,
    link: hasPage
      ? artistLink(answer.id_artiste ?? '')
      : filterLink('tracks', 'search_view_own_tracks'),
    side: tracksSide('search_side_artist', answer.morceaux),
  };
}

function trackView(answer: SearchTrackAnswer, inDoubt: boolean): PartialView {
  const album = answer.id_playlist ? albumLink(answer.id_playlist) : null;
  const artist = answer.id_artiste ? artistLink(answer.id_artiste) : null;
  const duration = Number(answer.duree) > 0 ? new ToMMSSPipe().transform(answer.duree) : '';
  return {
    title: answer.nom,
    details:
      inDoubt || !album
        ? texts(answer.artiste, duration)
        : texts(answer.artiste, answer.titre_album, answer.year_release),
    image: answer.url_image ?? trackImage(answer.morceaux[0]),
    round: false,
    // In doubt, the album has its own answer beside
    link: inDoubt ? (artist ?? album) : (album ?? artist),
    side: tracksSide('search_side_track', answer.morceaux, {
      title: { key: 'search_side_track', params: { artist: answer.nom_fiche ?? answer.artiste } },
      offset: 1,
    }),
  };
}

function albumView(answer: SearchAlbumAnswer): PartialView {
  return {
    title: answer.nom,
    details: [
      ...texts(answer.artiste, answer.year_release),
      count('search_count_titles', answer.nb_titres),
    ],
    image: answer.url_image ?? trackImage(answer.morceaux[0]),
    round: false,
    link: albumLink(answer.id_playlist),
    side: tracksSide('search_side_album', answer.morceaux, { numbered: true }),
    playlistId: answer.id_playlist,
  };
}

function playlistView(answer: SearchPlaylistAnswer, lang: string): PartialView {
  const card = showcaseCard(answer.playlist, lang);
  return {
    title: card.title,
    details: texts(card.tagline),
    image: '',
    round: false,
    cover: card.cover,
    tint: coverArtwork(card.id).panel,
    link: { commands: ['/explore', card.id], label: { key: 'home_voir_playlist' } },
    side: tracksSide('search_same_spirit', [], {
      playlists: answer.voisines.slice(0, SIDE_PLAYLISTS),
    }),
    playlistId: answer.id_playlist,
    thematique: card.id,
  };
}

function partialView(answer: SearchAnswer, lang: string, inDoubt: boolean): PartialView {
  switch (answer.type) {
    case 'artiste':
      return artistView(answer);
    case 'morceau':
      return trackView(answer, inDoubt);
    case 'album':
      return albumView(answer);
    case 'playlist':
      return playlistView(answer, lang);
  }
}

/** inDoubt: one of two answers, displayed without its side list */
export function answerView(answer: SearchAnswer, lang: string, inDoubt: boolean): AnswerView {
  const view = partialView(answer, lang, inDoubt);
  const { side } = view;
  return {
    cover: null,
    tint: 'var(--bs-primary)',
    playlistId: '',
    thematique: null,
    ...view,
    type: ANSWER_TYPES[answer.type],
    side: !inDoubt && side && side.tracks.length + side.playlists.length > 0 ? side : null,
  };
}

/** « The track or the album? », above two answers */
export function doubtTitle(answers: readonly SearchAnswer[]): TranslatedText | null {
  if (answers.length < 2) {
    return null;
  }
  const [first, second] = answers.map(answer => ANSWER_TYPES[answer.type]);
  return first === second
    ? { key: 'search_doubt_playlists' }
    : { key: 'search_doubt', params: { first, second } };
}

/** Titles that only depend on the section */
const SECTION_TITLES: Record<SearchSection['cle'], string> = {
  albums_artiste: 'search_section_artist_albums',
  albums_contenant: 'search_section_albums_named',
  albums: 'albums',
  artistes_playlist: 'search_section_playlist_artists',
  artistes_proches: 'search_same_spirit',
  artistes: 'artistes',
  autres_morceaux: 'search_section_other_tracks',
  meme_titre: 'search_section_same_title',
  morceaux: 'morceaux',
  playlists_du_moment: 'search_section_current_playlists',
  playlists_proches: 'search_section_close_playlists',
  versions: 'search_section_versions',
};

export function sectionTitle(
  section: SearchSection,
  answers: readonly SearchAnswer[]
): TranslatedText {
  const params = { artist: section.artiste ?? '', query: section.texte ?? '' };
  if (section.cle === 'albums_artiste' && answers.length === 1) {
    if (answers[0].type === 'artiste') {
      return { key: 'search_section_own_albums' };
    }
    if (answers[0].type === 'album') {
      return { key: 'search_section_other_albums', params };
    }
  }
  return { key: SECTION_TITLES[section.cle], params };
}

const SECTION_FILTERS: Partial<Record<SearchSection['cle'], SearchFilter>> = {
  albums_contenant: 'albums',
  albums: 'albums',
  artistes: 'artists',
  autres_morceaux: 'tracks',
  morceaux: 'tracks',
};

/** Whole list behind a section that only shows its first results */
export function sectionLink(section: SearchSection): SearchLink | null {
  if (section.cle === 'playlists_du_moment') {
    return { commands: ['/explore'], label: { key: 'show_all' } };
  }
  const shown = (section.albums ?? section.artistes ?? section.morceaux ?? []).length;
  const total = section.nombre ?? 0;
  if (total <= shown) {
    return null;
  }
  if (section.cle === 'albums_artiste') {
    return section.id_artiste
      ? {
          commands: ['/artist', section.id_artiste],
          label: count('search_view_albums', total),
        }
      : null;
  }
  const filter = SECTION_FILTERS[section.cle];
  return filter ? filterLink(filter, 'show_all') : null;
}
