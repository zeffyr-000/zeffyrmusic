/** Square for the site and app, share for link previews (og:image). */
export type CoverFormat = 'square' | 'share';

/** Colours that go with a drawing. */
export interface CoverArtwork {
  /** Title, at least 4.5:1 on the shade */
  readonly text: string;
  /** Gradient under the title; also fills the cover while the drawing loads */
  readonly shade: string;
  /** Opacity of the shade at the bottom of the cover, in percent */
  readonly strength: number;
  /** Plain side of the share format */
  readonly panel: string;
  /** Share format: the panel is light, the title and the logo are dark */
  readonly lightPanel?: boolean;
  /** Share format: longer fade, for a drawing with an object on its left edge */
  readonly wideFade?: boolean;
}

/** Everything the cover needs to draw a thematic playlist. */
export interface PlaylistCoverData {
  /** Playlist identifiant: names its drawing and its colours */
  readonly id: string;
  readonly title: string;
  /** Written above the title: name of the playlist when the title is its artist of the month */
  readonly label?: string;
}

/** One row of the thematic playlists catalogue; the family, pictogram and tone are no longer drawn. */
export interface CatalogPlaylistApi {
  readonly id: string;
  readonly titre: string;
  readonly titre_en: string;
}
