import { PLATFORM_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { BehaviorSubject, NEVER, Observable, Subject, of, throwError } from 'rxjs';
import { SearchResults } from '../models/search.model';
import { ArtistService } from '../services/artist.service';
import { PlayerService } from '../services/player.service';
import { SearchService } from '../services/search.service';
import { UserLibraryService } from '../services/user-library.service';
import {
  createAlbumAnswer,
  createArtistAnswer,
  createMockVideos,
  createPlaylistCard,
  createSearchAlbum,
  createSearchResults,
  createTrackAnswer,
} from '../testing/fixtures';
import { createPlayerServiceMock } from '../testing/mock-factories';
import { getTranslocoTestingProviders } from '../transloco-testing';
import { SearchComponent } from './search.component';

const RELATED = [{ id_artiste: 8, nom: 'Garou', id_artiste_deezer: 20 }];

describe('SearchComponent', () => {
  let fixture: ComponentFixture<SearchComponent>;
  let component: SearchComponent;
  let platformId: string;
  let params: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let queryParams: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  const searchService = { search: vi.fn(), searchYoutube: vi.fn() };
  const artistService = { getRelatedArtists: vi.fn() };
  const analytics = { pageView: vi.fn(), event: vi.fn() };

  const byTestId = (id: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(`[data-testid="${id}"]`);
  const allByTestId = (id: string): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll(`[data-testid="${id}"]`));

  const search = (
    results: Partial<SearchResults> | Observable<SearchResults>,
    platform = 'browser'
  ): void => {
    platformId = platform;
    searchService.search.mockReturnValue(
      results instanceof Observable ? results : of(createSearchResults(results))
    );
    TestBed.inject(TranslocoService).setActiveLang('fr');
    fixture = TestBed.createComponent(SearchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };
  beforeEach(async () => {
    vi.resetAllMocks();
    platformId = 'browser';
    artistService.getRelatedArtists.mockReturnValue(of(RELATED));
    params = new BehaviorSubject(convertToParamMap({ query: 'queen' }));
    queryParams = new BehaviorSubject(convertToParamMap({}));

    await TestBed.configureTestingModule({
      imports: [SearchComponent],
      providers: [
        getTranslocoTestingProviders(),
        { provide: PLATFORM_ID, useFactory: () => platformId },
        provideRouter([{ path: '**', children: [] }]),
        { provide: SearchService, useValue: searchService },
        { provide: ArtistService, useValue: artistService },
        { provide: PlayerService, useValue: createPlayerServiceMock() },
        { provide: GoogleAnalyticsService, useValue: analytics },
        { provide: UserLibraryService, useValue: { isLiked: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { url: ['search', 'queen'] },
            paramMap: params,
            queryParamMap: queryParams,
          },
        },
      ],
    }).compileComponents();
  });

  describe('results', () => {
    it('should show the answer, its sections, then the artists of the same vein', () => {
      search({
        reponses: [createArtistAnswer()],
        sections: [{ cle: 'albums_artiste', albums: [createSearchAlbum()] }],
        albums: [createSearchAlbum()],
      });

      expect(allByTestId('search-answer')).toHaveLength(1);
      expect(component.sections().map(section => section.cle)).toEqual([
        'albums_artiste',
        'artistes_proches',
      ]);
      expect(artistService.getRelatedArtists).toHaveBeenCalledWith('5');
      expect(byTestId('search-no-results')).toBeNull();
      expect(TestBed.inject(Title).getTitle()).toContain('queen');
      expect(analytics.pageView).toHaveBeenCalledWith('/search/queen', expect.any(String));
    });

    it('should ask between two answers, without looking for close artists', () => {
      search({ reponses: [createTrackAnswer(), createAlbumAnswer()] });

      expect(allByTestId('search-answer')).toHaveLength(2);
      expect(byTestId('search-doubt')).not.toBeNull();
      expect(byTestId('search-side')).toBeNull();
      expect(artistService.getRelatedArtists).not.toHaveBeenCalled();
    });

    it('should do without the close artists when they do not come', () => {
      artistService.getRelatedArtists.mockReturnValue(throwError(() => new Error('504')));

      search({ reponses: [createAlbumAnswer()] });

      expect(allByTestId('search-answer')).toHaveLength(1);
      expect(component.sections()).toEqual([]);
    });

    it('should leave the close artists and the analytics to the browser', () => {
      search({ reponses: [createArtistAnswer()] }, 'server');

      expect(allByTestId('search-answer')).toHaveLength(1);
      expect(artistService.getRelatedArtists).not.toHaveBeenCalled();
      expect(analytics.pageView).not.toHaveBeenCalled();
    });

    it('should keep the skeletons while the results are pending', () => {
      search(NEVER);

      expect(byTestId('search-loading')).not.toBeNull();
      expect(byTestId('search-no-results')).toBeNull();
    });

    it('should forget the previous search', () => {
      search({ reponses: [createArtistAnswer()], correction: 'Queen' });
      searchService.search.mockReturnValue(of(createSearchResults()));

      params.next(convertToParamMap({ query: 'xqzvbnm' }));
      fixture.detectChanges();

      expect(searchService.search).toHaveBeenLastCalledWith('xqzvbnm');
      expect(component.correction()).toBeNull();
      expect(component.sections()).toEqual([]);
      expect(byTestId('search-no-results')).not.toBeNull();
    });
  });

  describe('spelling', () => {
    it('should announce a correction and use the corrected name as heading', () => {
      search({ correction: 'Coldplay', reponses: [createArtistAnswer({ nom: 'Coldplay' })] });

      expect(component.correction()).toBe('Coldplay');
      expect(byTestId('search-correction')).not.toBeNull();
      expect(byTestId('search-suggestion')).toBeNull();
    });

    it('should offer a close name without applying it', () => {
      search({ suggestion: 'AC/DC' });
      const link = byTestId('search-suggestion')?.querySelector('a');

      link?.click();

      expect(link?.getAttribute('href')).toBe('/search/AC%20DC');
      expect(byTestId('search-no-results')).toBeNull();
      expect(analytics.event).toHaveBeenCalledWith('search_suggestion_click', 'search', 'spelling');
    });
  });

  describe('without results', () => {
    it('should say so once, with playlists to listen to', () => {
      search({
        sections: [
          { cle: 'playlists_du_moment', playlists: [createPlaylistCard('disco', 'Disco')] },
        ],
      });

      expect(byTestId('search-title')?.textContent).toContain('Aucun résultat');
      expect(byTestId('search-no-results')).not.toBeNull();
      expect(allByTestId('playlist-card')).toHaveLength(1);
      expect(allByTestId('search-filter')).toHaveLength(0);
      expect(analytics.event).toHaveBeenCalledExactlyOnceWith(
        'search_no_results',
        'search',
        'queen'
      );
    });

    it.each([
      ['an error', throwError(() => new Error('400'))],
      ['an unexpected body', of('Fatal error' as unknown as SearchResults)],
    ])('should not count %s as a search without results', (_, response) => {
      search(response);

      expect(byTestId('search-no-results')).not.toBeNull();
      expect(analytics.event).not.toHaveBeenCalled();
      expect(TestBed.inject(Title).getTitle()).toContain('queen');
    });
  });

  describe('filters', () => {
    const results: Partial<SearchResults> = {
      reponses: [createArtistAnswer()],
      artistes: [{ id_artiste: '5', artiste: 'Queen', id_artiste_deezer: '412' }],
      albums: [createSearchAlbum()],
      morceaux: createMockVideos(3),
    };
    const show = (type: string): void => {
      queryParams.next(convertToParamMap({ type }));
      fixture.detectChanges();
    };

    it('should only offer the kinds that have results', () => {
      search(results);

      expect(component.filters().map(filter => filter.type)).toEqual([
        'tracks',
        'albums',
        'artists',
      ]);
    });

    it('should write the chosen filter in the URL', () => {
      search(results);
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      allByTestId('search-filter')[1].click();

      expect(navigate).toHaveBeenCalledWith(
        [],
        expect.objectContaining({ queryParams: { type: 'albums' } })
      );
    });

    it('should show the whole list of a kind in place of the answer', () => {
      search(results);

      show('albums');
      allByTestId('search-card')[0].click();
      expect(byTestId('search-results-albums')).not.toBeNull();
      expect(byTestId('search-answer')).toBeNull();

      show('artists');
      allByTestId('search-card')[0].click();
      expect(byTestId('search-results-artists')).not.toBeNull();
      expect(analytics.event.mock.calls.map(call => call.slice(2))).toEqual([
        ['album', 1],
        ['artist', 1],
      ]);
    });

    it('should ignore a filter without results', () => {
      search(results);

      show('playlists');

      expect(component.activeFilter()).toBeNull();
      expect(byTestId('search-answer')).not.toBeNull();
    });

    it('should show the playlists', () => {
      search({ playlists: [createPlaylistCard('disco', 'Disco')] });

      show('playlists');

      expect(byTestId('search-results-playlists')).not.toBeNull();
    });

    it('should list the tracks', () => {
      search(results);

      show('tracks');

      expect(allByTestId('search-list-track')).toHaveLength(3);
      expect(byTestId('search-answer')).toBeNull();
    });
  });

  describe('weak results', () => {
    const weak = { a_completer: true, morceaux: createMockVideos(1) };

    it('should appear once completed by YouTube', () => {
      const youtube = new Subject<SearchResults>();
      searchService.searchYoutube.mockReturnValue(youtube);
      search(weak);
      expect(byTestId('search-loading')).not.toBeNull();
      expect(allByTestId('search-filter')).toHaveLength(0);
      expect(analytics.pageView).not.toHaveBeenCalled();

      youtube.next(createSearchResults({ reponses: [createArtistAnswer()] }));
      fixture.detectChanges();

      expect(searchService.searchYoutube).toHaveBeenCalledExactlyOnceWith('queen');
      expect(byTestId('search-loading')).toBeNull();
      expect(allByTestId('search-answer')).toHaveLength(1);
      expect(analytics.pageView).toHaveBeenCalledOnce();
      expect(artistService.getRelatedArtists).toHaveBeenCalledWith('5');
    });

    it.each([
      ['fails', throwError(() => new Error('500'))],
      ['answers something else', of('Fatal error' as unknown as SearchResults)],
    ])('should be shown as they are when YouTube %s', (_, response) => {
      searchService.searchYoutube.mockReturnValue(response);

      search(weak);

      expect(byTestId('search-loading')).toBeNull();
      expect(component.tracks()).toHaveLength(1);
    });

    it('should be shown as they are when YouTube takes too long', () => {
      vi.useFakeTimers();
      searchService.searchYoutube.mockReturnValue(NEVER);
      search(weak);

      vi.advanceTimersByTime(8000);
      fixture.detectChanges();
      vi.useRealTimers();

      expect(component.tracks()).toHaveLength(1);
    });

    it('should wait for the browser', () => {
      search(weak, 'server');

      expect(searchService.searchYoutube).not.toHaveBeenCalled();
      expect(byTestId('search-loading')).not.toBeNull();
    });

    it('should not ask YouTube when the catalogue is enough', () => {
      search({ reponses: [createArtistAnswer()] });

      expect(searchService.searchYoutube).not.toHaveBeenCalled();
    });
  });
});
