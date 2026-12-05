/**
 * Admin thematic playlists — API contract models
 *
 * GET /api/admin/explore
 *
 * Every thematic playlist in catalogue order, with its place in the build schedule and its last
 * build report, then the latest runs of the build (end of cron:jour4), newest first.
 */

/**
 * Place in the build schedule. Values are the contract with the backend and each one has an
 * `admin_thematic_schedule_<code>` translation key.
 */
export type ThematicSchedule =
  'prochain_passage' | 'due' | 'semaine' | 'mois_prochain' | 'hors_saison' | 'bloquee';

/** Last build report of a playlist, written with it (`etat` column). */
export interface ThematicBuildStateApi {
  date: number;
  titres: number;
  /** Tracks removed by the AI check this month, "artist - title (reason)". */
  retires: string[];
  /** Artists or tracks named by the hook that the build could not include. */
  cites_absents: string[];
  /** Sources that ran but returned nothing, "type {params}". */
  sources_vides: string[];
  /** False when the last write only added videos found by the YouTube searches. */
  renouvellement: boolean;
}

export interface ThematicPlaylistApi {
  identifiant: string;
  titre: string;
  actualisation: 'flux' | 'rotation' | 'saisonniere';
  hebdomadaire: boolean;
  publiee: boolean;
  id_playlist: number;
  titres: number;
  date_maj: number;
  date_renouvellement: number;
  planning: ThematicSchedule;
  /** Expected renewal date for `semaine` and `mois_prochain`, 0 otherwise. */
  prochaine: number;
  etat: ThematicBuildStateApi | null;
}

export interface ThematicRunApi {
  date_debut: number;
  duree: number;
  fabriquees: number;
  recherches: number;
  unites: number;
  bilan: string[];
}

export interface AdminThematicPlaylistsApi {
  playlists: ThematicPlaylistApi[];
  passages: ThematicRunApi[];
  /** Track count a playlist needs to be published at launch. */
  minimum: number;
}

/** Renewal rhythm, each with an `admin_thematic_rhythm_<code>` translation key. */
export type ThematicRhythm = 'weekly' | 'monthly_feed' | 'rotation' | 'seasonal';

export interface ThematicPlaylistRow {
  identifiant: string;
  title: string;
  rhythm: ThematicRhythm;
  trackCount: number;
  belowMinimum: boolean;
  /** Last write (unix seconds), 0 if never built. */
  updatedAt: number;
  /** Last full renewal (unix seconds), 0 if never built. */
  renewedAt: number;
  schedule: ThematicSchedule;
  nextRenewalAt: number;
  removed: string[];
  missingCited: string[];
  emptySources: string[];
}

export interface ThematicRun {
  startedAt: number;
  durationSeconds: number;
  built: number;
  searches: number;
  units: number;
  report: string[];
}

export interface AdminThematicPlaylists {
  playlists: ThematicPlaylistRow[];
  runs: ThematicRun[];
  minimum: number;
}
