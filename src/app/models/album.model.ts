import { HomeExplore } from './playlist-thematique.model';

export interface Album {
  artist: string;
  id_playlist: string;
  img_big: string;
  og_image?: string;
  title: string;
  titre: string;
  year_release: number;
  /** Mean Deezer rank of the album's tracks (0–1,000,000); 0 or absent when not measured yet. */
  popularity?: number;
}

/** Sort order of an artist's albums: release date (API order) or popularity. */
export type AlbumSort = 'date' | 'popularity';

/** GET home_init: the home page, /top and /albums */
export interface HomeInit {
  top: HomeAlbum[];
  top_albums: HomeAlbum[];
  explore?: HomeExplore;
}

export interface HomeAlbum {
  id: string;
  id_playlist?: string;
  titre: string;
  artiste?: string;
  description: string;
  url_image: string;
  decade?: boolean;
}
