import { HttpClient } from '@angular/common/http';
import { PLATFORM_ID, TransferState, makeStateKey, inject, Service } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { ArtistData, RelatedArtist } from '../models/artist.model';
import { isPlatformServer } from '@angular/common';

const ARTIST_KEY = (id: string) => makeStateKey<ArtistData>(`artist-${id}`);

@Service()
export class ArtistService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly httpClient = inject(HttpClient);
  private readonly transferState = inject(TransferState);

  getArtist(idArtist: string): Observable<ArtistData> {
    const key = ARTIST_KEY(idArtist);
    const storedValue = this.transferState.get(key, null);

    if (storedValue) {
      return of(storedValue);
    }

    return this.httpClient.get<ArtistData>(environment.URL_SERVER + 'json/artist/' + idArtist).pipe(
      tap(data => {
        if (isPlatformServer(this.platformId)) {
          this.transferState.set(key, data);
        }
      })
    );
  }

  /** Artists of the same vein, asked apart from the page: the API waits for Deezer */
  getRelatedArtists(idArtist: string): Observable<RelatedArtist[]> {
    return this.httpClient.get<RelatedArtist[]>(
      `${environment.URL_SERVER}json/artist/${idArtist}/related`
    );
  }
}
