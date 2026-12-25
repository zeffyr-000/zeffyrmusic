/**
 * Shared test data fixtures.
 *
 * Prefer these factories over inline object literals repeated across specs.
 * Each factory returns a fresh object so tests cannot mutate shared state.
 */
import type { PlaylistThematiqueCard } from '../models/playlist-thematique.model';
import type {
  Album,
  SearchAlbumAnswer,
  SearchArtistAnswer,
  SearchPlaylistAnswer,
  SearchResults,
  SearchTrackAnswer,
} from '../models/search.model';
import type { Video } from '../models/video.model';

export function createMockVideo(overrides: Partial<Video> = {}): Video {
  return {
    id_video: 'v1',
    key: 'k1',
    titre: 'Song 1',
    duree: '180',
    artiste: 'A1',
    artists: [{ label: 'A1', id_artist: '' }],
    id_playlist: 'p1',
    ordre: '1',
    titre_album: 'Album 1',
    ...overrides,
  };
}

export function createMockVideos(count: number): Video[] {
  return Array.from({ length: count }, (_, i) =>
    createMockVideo({
      id_video: `v${i + 1}`,
      key: `k${i + 1}`,
      titre: `Song ${i + 1}`,
      artiste: `A${i + 1}`,
      artists: [{ label: `A${i + 1}`, id_artist: '' }],
      ordre: `${i + 1}`,
    })
  );
}

export function createPlaylistCard(
  identifiant: string,
  fr: string,
  en = fr
): PlaylistThematiqueCard {
  return {
    identifiant,
    famille: 'epoques',
    titre: { fr, en },
    accroche: { fr: `Accroche ${fr}`, en: `Tagline ${en}` },
    pictogramme: '',
    ton: 0,
    artiste: '',
  };
}

export function createSearchAlbum(overrides: Partial<Album> = {}): Album {
  return {
    id_playlist: '10',
    artiste: 'Queen',
    titre: 'Jazz',
    url_image: 'https://covers.test/jazz.jpg',
    year_release: 1978,
    ...overrides,
  };
}

export function createArtistAnswer(
  overrides: Partial<SearchArtistAnswer> = {}
): SearchArtistAnswer {
  return {
    type: 'artiste',
    nom: 'Queen',
    id_artiste: '5',
    id_artiste_deezer: '412',
    url_image: null,
    nb_albums: 32,
    nb_morceaux: null,
    morceaux: createMockVideos(6),
    ...overrides,
  };
}

export function createTrackAnswer(overrides: Partial<SearchTrackAnswer> = {}): SearchTrackAnswer {
  return {
    type: 'morceau',
    nom: 'Thriller',
    artiste: 'Michael Jackson',
    nom_fiche: 'Michael Jackson',
    id_artiste: '7',
    duree: '357',
    id_playlist: '20',
    titre_album: 'Thriller 25',
    year_release: 1982,
    url_image: 'https://covers.test/thriller-25.jpg',
    morceaux: createMockVideos(6),
    ...overrides,
  };
}

export function createAlbumAnswer(overrides: Partial<SearchAlbumAnswer> = {}): SearchAlbumAnswer {
  return {
    type: 'album',
    nom: 'Thriller',
    artiste: 'Michael Jackson',
    id_artiste: '7',
    id_playlist: '21',
    year_release: 1982,
    url_image: 'https://covers.test/thriller.jpg',
    nb_titres: 9,
    morceaux: createMockVideos(9),
    ...overrides,
  };
}

export function createPlaylistAnswer(
  overrides: Partial<SearchPlaylistAnswer> = {}
): SearchPlaylistAnswer {
  return {
    type: 'playlist',
    playlist: createPlaylistCard('annees-80', 'Années 80', 'The 80s'),
    id_playlist: '30',
    voisines: [createPlaylistCard('disco', 'Disco')],
    morceaux: createMockVideos(3),
    ...overrides,
  };
}

export function createSearchResults(overrides: Partial<SearchResults> = {}): SearchResults {
  return {
    correction: null,
    suggestion: null,
    a_completer: false,
    reponses: [],
    sections: [],
    artistes: [],
    albums: [],
    morceaux: [],
    playlists: [],
    ...overrides,
  };
}
