import { HttpClient } from '@angular/common/http';
import { PLATFORM_ID, makeStateKey, TransferState, inject, Service } from '@angular/core';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { SearchResults, SearchSuggestion } from '../models/search.model';
import { isPlatformServer } from '@angular/common';

const SEARCH_KEY = (query: string) => makeStateKey<SearchResults>(`search-${query}`);

// In the query string, not in the path: Apache answers 404 to an encoded slash (« ac/dc ») before the API runs
const searchUrl = (endpoint: string, query: string) =>
  `${environment.URL_SERVER}${endpoint}?q=${encodeURIComponent(query)}`;

@Service()
export class SearchService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly httpClient = inject(HttpClient);
  private readonly transferState = inject(TransferState);

  search(query: string): Observable<SearchResults> {
    const key = SEARCH_KEY(query);
    const storedValue = this.transferState.get(key, null);

    if (storedValue && !isPlatformServer(this.platformId)) {
      this.transferState.remove(key);
      return of(storedValue);
    }

    return this.httpClient.get<SearchResults>(searchUrl('json/search', query)).pipe(
      tap(data => {
        if (isPlatformServer(this.platformId)) {
          this.transferState.set(key, data);
        }
      })
    );
  }

  /** The same page completed by YouTube, whose searches are counted: only for weak results, and never on the server */
  searchYoutube(query: string): Observable<SearchResults> {
    return this.httpClient.get<SearchResults>(searchUrl('json/search/youtube', query));
  }

  /** lang: playlists are found by their title in this language */
  suggestions(query: string, lang: string): Observable<SearchSuggestion[]> {
    return this.httpClient.get<SearchSuggestion[]>(
      `${searchUrl('recherche2', query)}&lang=${lang}`
    );
  }
}
