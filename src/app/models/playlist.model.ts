import { Video } from './video.model';
import { PlaylistThematique } from './playlist-thematique.model';

export interface Playlist {
  id_playlist: string;
  id_perso: string;
  title: string;
  description: string;
  est_suivi: boolean;
  id_top?: string;
  decade?: boolean;
  img_big: string;
  og_image?: string;
  liste_video: string[];
  str_index: number[];
  tab_video: Video[];
  est_prive?: boolean;
  titre?: string;
  artiste?: string;
  id_artiste?: string;
  year?: number;
  /** Set by json/explore/:identifiant */
  playlist_thematique?: PlaylistThematique;
  /** Unknown or not yet built thematic playlist */
  introuvable?: boolean;
}

export interface PlaylistResult {
  id_playlist: string;
  artiste: string;
  ordre: string;
  titre: string;
  url_image: string;
  year_release: number;
}

export interface UserPlaylist {
  id_playlist: string;
  titre: string;
  prive: boolean;
}
