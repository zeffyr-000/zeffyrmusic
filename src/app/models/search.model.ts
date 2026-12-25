import { PlaylistThematiqueCard } from './playlist-thematique.model';
import { Video } from './video.model';

export interface Album {
  artiste: string;
  id_playlist: string;
  titre: string;
  url_image: string;
  year_release: number | null;
}

/** Playable track; its album is told only when it belongs to the artist */
export type SearchTrack = Omit<Video, 'titre_album'> & {
  titre_album?: string;
  url_image?: string | null;
};

interface SearchAnswerBase {
  /** What « Listen » plays; an artist or a track goes on with the other tracks of the artist */
  morceaux: SearchTrack[];
}

export interface SearchArtistAnswer extends SearchAnswerBase {
  type: 'artiste';
  nom: string;
  /** Null for an artist known by their tracks only, who has no page */
  id_artiste: string | null;
  id_artiste_deezer: string | null;
  url_image: string | null;
  nb_albums: number;
  nb_morceaux: number | null;
}

export interface SearchTrackAnswer extends SearchAnswerBase {
  type: 'morceau';
  nom: string;
  artiste: string;
  /** Name on the page of the artist: Lady Gaga for "Lady Gaga, Bruno Mars" */
  nom_fiche: string | null;
  id_artiste: string | null;
  duree: string;
  id_playlist: string | null;
  titre_album: string | null;
  year_release: number | null;
  url_image: string | null;
}

export interface SearchAlbumAnswer extends SearchAnswerBase {
  type: 'album';
  nom: string;
  artiste: string | null;
  id_artiste: string | null;
  id_playlist: string;
  year_release: number | null;
  url_image: string | null;
  nb_titres: number;
}

export interface SearchPlaylistAnswer extends SearchAnswerBase {
  type: 'playlist';
  playlist: PlaylistThematiqueCard;
  id_playlist: string;
  voisines: PlaylistThematiqueCard[];
}

/** What the search most likely means, at the top of the page */
export type SearchAnswer =
  SearchArtistAnswer | SearchTrackAnswer | SearchAlbumAnswer | SearchPlaylistAnswer;

export type SearchSectionKey =
  | 'albums_artiste'
  | 'albums_contenant'
  | 'albums'
  | 'artistes_playlist'
  | 'artistes_proches'
  | 'artistes'
  | 'autres_morceaux'
  | 'meme_titre'
  | 'morceaux'
  | 'playlists_du_moment'
  | 'playlists_proches'
  | 'versions';

/** Block under the answer, never empty; it holds one kind of result */
export interface SearchSection {
  cle: SearchSectionKey;
  artiste?: string;
  id_artiste?: string | null;
  /** Name or query quoted in the title */
  texte?: string;
  /** Size of the whole list, of which the section shows the first ones */
  nombre?: number;
  albums?: Album[];
  morceaux?: SearchTrack[];
  artistes?: SearchArtist[];
  playlists?: PlaylistThematiqueCard[];
}

export interface SearchArtist {
  id_artiste: string;
  id_artiste_deezer: string;
  artiste: string;
}

/** GET json/search, and json/search/youtube */
export interface SearchResults {
  /** The results are those of this name: the query itself matched nothing */
  correction: string | null;
  /** A close name, offered but not applied */
  suggestion: string | null;
  /** Too few results: json/search/youtube has the same page, completed */
  a_completer: boolean;
  /** None when nothing stands out, two in doubt */
  reponses: SearchAnswer[];
  sections: SearchSection[];
  /** Whole lists, behind the filters */
  artistes: SearchArtist[];
  albums: Album[];
  morceaux: SearchTrack[];
  playlists: PlaylistThematiqueCard[];
}

/** Kind of result, as named in the URL (?type=) */
export type SearchFilter = 'tracks' | 'albums' | 'artists' | 'playlists';

/** Kind of result, as named in the analytics events */
export type SearchResultType = 'artist' | 'album' | 'track' | 'playlist';

/** Entry of GET recherche2, which mixes the three kinds, the most likely first */
export type SearchSuggestion =
  | { type: 'artiste'; nom: string; id_artiste: string; id_artiste_deezer: string }
  | { type: 'playlist'; playlist: PlaylistThematiqueCard }
  | (Pick<Album, 'titre' | 'url_image' | 'id_playlist'> & {
      type: 'album';
      artiste: string | null;
    });
