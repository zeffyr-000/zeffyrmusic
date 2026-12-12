/**
 * UserData Store Models
 * User data: playlists, follows, likes
 */

import { FollowItem } from '../../models/follow.model';
import { UserPlaylist } from '../../models/playlist.model';
import { UserVideo, Video } from '../../models/video.model';

export interface UserDataState {
  playlists: UserPlaylist[];
  follows: FollowItem[];
  likedVideos: UserVideo[];
  /** Queue loaded at startup: the featured playlist of the home page */
  initialVideos: Video[];
  /** Its identifiant in Explore; empty when the API falls back on a top chart */
  initialThematique: string;
  initialTabIndex: number[];
  loading: boolean;
  error: string | null;
}

export const initialUserDataState: UserDataState = {
  playlists: [],
  follows: [],
  likedVideos: [],
  initialVideos: [],
  initialThematique: '',
  initialTabIndex: [],
  loading: false,
  error: null,
};
