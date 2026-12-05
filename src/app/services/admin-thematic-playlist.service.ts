import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AdminThematicPlaylists,
  AdminThematicPlaylistsApi,
  ThematicPlaylistApi,
  ThematicPlaylistRow,
  ThematicRhythm,
  ThematicRunApi,
  ThematicRun,
} from '../models/admin-thematic-playlist.model';

@Service()
export class AdminThematicPlaylistService {
  private readonly httpClient = inject(HttpClient);

  /** Thematic playlists with their schedule and last build report, then the latest build runs. */
  getOverview(): Observable<AdminThematicPlaylists> {
    return this.httpClient
      .get<AdminThematicPlaylistsApi>(environment.URL_SERVER + 'admin/explore')
      .pipe(
        map(response => ({
          playlists: response.playlists.map(playlist =>
            this.mapPlaylist(playlist, response.minimum)
          ),
          runs: response.passages.map(run => this.mapRun(run)),
          minimum: response.minimum,
        }))
      );
  }

  private mapPlaylist(playlist: ThematicPlaylistApi, minimum: number): ThematicPlaylistRow {
    return {
      identifiant: playlist.identifiant,
      title: playlist.titre,
      rhythm: this.rhythm(playlist),
      trackCount: playlist.titres,
      belowMinimum: playlist.titres < minimum,
      updatedAt: playlist.date_maj,
      renewedAt: playlist.date_renouvellement,
      schedule: playlist.planning,
      nextRenewalAt: playlist.prochaine,
      removed: playlist.etat?.retires ?? [],
      missingCited: playlist.etat?.cites_absents ?? [],
      emptySources: playlist.etat?.sources_vides ?? [],
    };
  }

  private rhythm(playlist: ThematicPlaylistApi): ThematicRhythm {
    if (playlist.hebdomadaire) return 'weekly';
    if (playlist.actualisation === 'flux') return 'monthly_feed';
    return playlist.actualisation === 'saisonniere' ? 'seasonal' : 'rotation';
  }

  private mapRun(run: ThematicRunApi): ThematicRun {
    return {
      startedAt: run.date_debut,
      durationSeconds: run.duree,
      built: run.fabriquees,
      searches: run.recherches,
      units: run.unites,
      report: run.bilan,
    };
  }
}
