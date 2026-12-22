/** Text returned by the API in both site languages */
export interface LocalizedText {
  fr: string;
  en: string;
}

/** Catalogue entry of a thematic playlist (API: playlist_thematique) */
export interface PlaylistThematique {
  identifiant: string;
  id_playlist: number;
  famille: string;
  titre: LocalizedText;
  accroche: LocalizedText;
  tags: string[];
  actualisation: 'flux' | 'rotation' | 'saisonniere';
  affichage: { debut: string; fin: string };
  /** No longer drawn, like `ton`: the cover is found by `identifiant` (playlist-cover) */
  pictogramme: string;
  ton: number;
  /** Artist of the month, written on its cover; empty for the other playlists */
  artiste: string;
  artistes: string[];
  nb_titres: number;
  remplace: number[];
  /** Last update, in Unix seconds; 0 when unset */
  date_maj: number;
}

/** Title, tagline and cover fields of a thematic playlist: what a card shows */
export type PlaylistThematiqueCard = Pick<
  PlaylistThematique,
  'identifiant' | 'famille' | 'titre' | 'accroche' | 'pictogramme' | 'ton' | 'artiste'
>;

/** Shelf of Explore: a title, a sentence and the identifiants of its playlists, in display order */
export interface PlaylistShelf {
  identifiant: string;
  titre: LocalizedText;
  texte: LocalizedText;
  playlists: string[];
}

/** Thematic playlists of the home page (explore in GET home_init); no playlist appears twice */
export interface HomeExplore {
  une: PlaylistThematiqueCard | null;
  aussi: PlaylistThematiqueCard[];
  rangee: PlaylistThematiqueCard[];
  nb_playlists: number;
}

/** Tag of the returned playlists, with how many of them carry it */
export interface PlaylistThematiqueTag {
  tag: string;
  libelle: LocalizedText;
  type: string;
  filtre_affiche: boolean;
  nombre: number;
}

/** GET json/explore */
export interface PlaylistsThematiques {
  playlists: PlaylistThematique[];
  tags: PlaylistThematiqueTag[];
  /** Shelves of Explore today; each playlist is on one shelf only */
  rayons: PlaylistShelf[];
}
