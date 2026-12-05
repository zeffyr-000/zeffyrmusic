import { HttpClient } from '@angular/common/http';
import { PLATFORM_ID, TransferState, makeStateKey, inject, Service } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlaylistsThematiques } from '../models/playlist-thematique.model';

const PLAYLISTS_THEMATIQUES_KEY = makeStateKey<PlaylistsThematiques>('playlists-thematiques');

@Service()
export class PlaylistThematiqueService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly httpClient = inject(HttpClient);
  private readonly transferState = inject(TransferState);

  /** Built thematic playlists in catalogue order, with their tags and today's featured ones */
  getPlaylists(): Observable<PlaylistsThematiques> {
    const isBrowser = isPlatformBrowser(this.platformId);
    const storedValue = this.transferState.get(PLAYLISTS_THEMATIQUES_KEY, null);

    if (storedValue && isBrowser) {
      this.transferState.remove(PLAYLISTS_THEMATIQUES_KEY);
      return of(storedValue);
    }

    return this.httpClient.get<PlaylistsThematiques>(environment.URL_SERVER + 'json/explore').pipe(
      tap(data => {
        if (!isBrowser) {
          this.transferState.set(PLAYLISTS_THEMATIQUES_KEY, data);
        }
      })
    );
  }
}
