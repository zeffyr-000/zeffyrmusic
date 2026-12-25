import {
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { EMPTY, Observable, catchError, map, of, switchMap, tap, timeout } from 'rxjs';
import { SkeletonCardComponent } from '../directives/skeleton-card/skeleton-card.component';
import { SearchFilter, SearchResults, SearchSection } from '../models/search.model';
import { PlaylistRowComponent } from '../playlist-showcase/playlist-row/playlist-row.component';
import { ArtistService } from '../services/artist.service';
import { SearchAnalyticsService } from '../services/search-analytics.service';
import { SearchService } from '../services/search.service';
import { withoutSlash } from '../utils';
import { SearchAnswerComponent } from './search-answer/search-answer.component';
import { SearchCardsComponent } from './search-cards/search-cards.component';
import { SearchSectionComponent } from './search-section/search-section.component';
import { SearchTrackListComponent } from './search-track-list/search-track-list.component';
import { albumCard, artistCard, doubtTitle } from './search.utils';

const FILTERS: readonly { type: SearchFilter; label: string }[] = [
  { type: 'tracks', label: 'morceaux' },
  { type: 'albums', label: 'albums' },
  { type: 'artists', label: 'artistes' },
  { type: 'playlists', label: 'search_filter_playlists' },
];

/** One full row of a laptop */
const RELATED_ARTISTS = 6;

/** Past this wait for YouTube, the page does with the catalogue */
const COMPLETION_TIMEOUT_MS = 8000;

/** Null for an unexpected body: a PHP error or the maintenance page, sent with a 200 */
const valid = (results: SearchResults | null): SearchResults | null =>
  Array.isArray(results?.reponses) ? results : null;

/** Search page: the most likely answer, what goes with it, or the whole list of one kind of result (?type=). */
@Component({
  selector: 'app-search',
  templateUrl: './search.component.html',
  styleUrl: './search.component.scss',
  imports: [
    RouterLink,
    PlaylistRowComponent,
    SearchAnswerComponent,
    SearchCardsComponent,
    SearchSectionComponent,
    SearchTrackListComponent,
    SkeletonCardComponent,
    TranslocoPipe,
  ],
})
export class SearchComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchService = inject(SearchService);
  private readonly artistService = inject(ArtistService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly translocoService = inject(TranslocoService);
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);
  private readonly analytics = inject(SearchAnalyticsService);

  protected readonly withoutSlash = withoutSlash;

  readonly query = signal('');
  /** Undefined until the API answers, null when it fails */
  private readonly received = signal<SearchResults | null | undefined>(undefined);
  private readonly relatedArtists = signal<SearchSection | null>(null);

  /** Also while YouTube completes weak results: the page only appears once, whole */
  readonly isLoading = computed(
    () => this.received() === undefined || !!this.received()?.a_completer
  );
  readonly results = computed(() => (this.isLoading() ? null : (this.received() ?? null)));

  readonly correction = computed(() => this.results()?.correction ?? null);
  readonly suggestion = computed(() => this.results()?.suggestion ?? null);
  readonly answers = computed(() => this.results()?.reponses ?? []);
  readonly doubt = computed(() => doubtTitle(this.answers()));
  readonly sections = computed(() => {
    const related = this.relatedArtists();
    return [...(this.results()?.sections ?? []), ...(related ? [related] : [])];
  });

  readonly tracks = computed(() => this.results()?.morceaux ?? []);
  readonly albums = computed(() =>
    (this.results()?.albums ?? []).map(album => albumCard(album, true))
  );
  readonly artists = computed(() => (this.results()?.artistes ?? []).map(artistCard));
  readonly playlists = computed(() => this.results()?.playlists ?? []);

  /** Only the kinds that have results */
  readonly filters = computed(() => {
    const counts: Record<SearchFilter, number> = {
      tracks: this.tracks().length,
      albums: this.albums().length,
      artists: this.artists().length,
      playlists: this.playlists().length,
    };
    return FILTERS.filter(filter => counts[filter.type] > 0);
  });
  private readonly requestedFilter = toSignal(
    this.activatedRoute.queryParamMap.pipe(map(params => params.get('type')))
  );
  readonly activeFilter = computed(
    () => this.filters().find(filter => filter.type === this.requestedFilter())?.type ?? null
  );

  readonly hasNoResults = computed(
    () => !this.isLoading() && this.answers().length === 0 && this.filters().length === 0
  );

  private readonly isBrowser = isPlatformBrowser(this.platformId);

  ngOnInit() {
    this.activatedRoute.paramMap
      .pipe(
        map(params => params.get('query') ?? ''),
        tap(query => this.reset(query)),
        switchMap(query => this.loadResults(query)),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  private reset(query: string): void {
    this.query.set(query);
    this.received.set(undefined);
    this.relatedArtists.set(null);
  }

  private loadResults(query: string): Observable<unknown> {
    return this.searchService.search(query).pipe(
      // The backend rejects some queries (e.g. Apache 400 on "%"): show the empty
      // state instead of an endless skeleton and an uncaughtException during SSR.
      catchError(() => of(null)),
      map(valid),
      tap(results => {
        this.received.set(results);
        this.updateSearchMeta();
      }),
      // YouTube, the analytics and the close artists are left to the browser
      switchMap(results => (this.isBrowser ? this.complete(query, results) : EMPTY)),
      tap(results => this.trackResults(results)),
      switchMap(results => this.loadRelatedArtists(results))
    );
  }

  /** Weak results are replaced by those that YouTube completes; they stay if it fails */
  private complete(query: string, results: SearchResults | null): Observable<SearchResults | null> {
    if (!results?.a_completer) {
      return of(results);
    }
    return this.searchService.searchYoutube(query).pipe(
      timeout(COMPLETION_TIMEOUT_MS),
      map(valid),
      catchError(() => of(null)),
      map(completed => ({ ...(completed ?? results), a_completer: false })),
      tap(completed => this.received.set(completed))
    );
  }

  private trackResults(results: SearchResults | null): void {
    if (!results) {
      return;
    }
    this.googleAnalyticsService.pageView(
      '/' + this.activatedRoute.snapshot.url.join('/'),
      this.titleService.getTitle()
    );
    if (this.hasNoResults()) {
      this.analytics.noResults(this.query());
    }
  }

  /** « In the same vein », under a single artist or album */
  private loadRelatedArtists(results: SearchResults | null): Observable<unknown> {
    const [answer, other] = results?.reponses ?? [];
    const idArtist =
      answer?.type === 'artiste' || answer?.type === 'album' ? answer.id_artiste : null;
    if (!idArtist || other) {
      return EMPTY;
    }
    return this.artistService.getRelatedArtists(idArtist).pipe(
      catchError(() => EMPTY),
      tap(artists => {
        const related = artists.slice(0, RELATED_ARTISTS).map(artist => ({
          artiste: artist.nom,
          id_artiste: String(artist.id_artiste),
          id_artiste_deezer: String(artist.id_artiste_deezer),
        }));
        this.relatedArtists.set(
          related.length > 0 ? { cle: 'artistes_proches', artistes: related } : null
        );
      })
    );
  }

  private updateSearchMeta(): void {
    this.titleService.setTitle(
      this.translocoService.translate('resultats_recherche', { query: this.query() }) +
        ' - Zeffyr Music'
    );
    const description = this.translocoService.translate('description_search', {
      query: this.query(),
    });
    if (description) {
      this.metaService.updateTag({
        name: 'description',
        content: description,
      });
    }
  }

  selectFilter(type: SearchFilter | null): void {
    void this.router.navigate([], { relativeTo: this.activatedRoute, queryParams: { type } });
  }

  onSpellingClick(): void {
    this.analytics.spellingClick();
  }

  onAlbumOpen(index: number): void {
    this.analytics.resultClick('album', index);
  }

  onArtistOpen(index: number): void {
    this.analytics.resultClick('artist', index);
  }
}
