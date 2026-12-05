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
  /** Start of the next display window of a seasonal playlist (Unix seconds); 0 when none or ongoing */
  prochain_affichage: number;
  /** Pictogram key of the cover (PICTOGRAMS in playlist-cover) */
  pictogramme: string;
  /** Cover background, one of the three tones of the family: 0, 1 or 2 */
  ton: number;
  artistes: string[];
  nb_titres: number;
  remplace: number[];
  /** Unix timestamps in seconds; 0 when unset */
  date_creation: number;
  date_maj: number;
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
  /** Identifiants of the « De saison » section for the current period */
  aussi: string[];
}
