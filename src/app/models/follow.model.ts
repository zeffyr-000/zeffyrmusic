import { PlaylistThematiqueCard } from './playlist-thematique.model';

export interface FollowItem {
  id_playlist: string;
  titre: string;
  artiste?: string;
  url_image?: string;
  /** Set on a playlist of Explore, whose cover is drawn from these fields */
  thematique?: PlaylistThematiqueCard | null;
}
