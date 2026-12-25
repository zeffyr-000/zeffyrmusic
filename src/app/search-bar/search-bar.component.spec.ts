import { NgZone, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { of, Subject, throwError } from 'rxjs';
import { SearchBarComponent, SearchResultItem } from './search-bar.component';
import { TranslocoService } from '@jsverse/transloco';
import { MockTestComponent } from '../mock-test.component';
import { SearchService } from '../services/search.service';
import { SearchSuggestion } from '../models/search.model';
import { createPlaylistCard } from '../testing/fixtures';
import { getTranslocoTestingProviders } from '../transloco-testing';

describe('SearchBarComponent', () => {
  let component: SearchBarComponent;
  let fixture: ComponentFixture<SearchBarComponent>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let googleAnalyticsServiceSpy: { pageView: any; event: any };
  let ngZone: NgZone;
  let searchServiceMock: Partial<SearchService>;
  const suggestions: SearchSuggestion[] = [
    {
      type: 'playlist',
      playlist: createPlaylistCard('annees-80', 'Années 80', 'The ’80s'),
    },
    { type: 'artiste', nom: 'Anne Sila', id_artiste: '12', id_artiste_deezer: '34' },
    {
      type: 'album',
      titre: 'Les années',
      artiste: 'Calogero',
      url_image: 'cover.jpg',
      id_playlist: '56',
    },
  ];

  beforeEach(async () => {
    googleAnalyticsServiceSpy = { pageView: vi.fn(), event: vi.fn() };
    searchServiceMock = {
      suggestions: vi.fn().mockReturnValue(of(suggestions)),
    };

    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: 'test', component: MockTestComponent },
          { path: 'search/:query', component: MockTestComponent },
        ]),
        SearchBarComponent,
      ],
      declarations: [MockTestComponent],
      providers: [
        getTranslocoTestingProviders(),
        { provide: SearchService, useValue: searchServiceMock },
        { provide: GoogleAnalyticsService, useValue: googleAnalyticsServiceSpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    TestBed.inject(TranslocoService).setDefaultLang('en');
  });

  beforeEach(() => {
    ngZone = TestBed.inject(NgZone);
    fixture = TestBed.createComponent(SearchBarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should have a searchTypeahead function', () => {
    expect(component.searchTypeahead).toBeDefined();
    expect(typeof component.searchTypeahead).toBe('function');
  });

  it('should write a search in the input, but not a selected item', () => {
    expect(component.inputFormatter('queen')).toBe('queen');
    expect(component.inputFormatter({ type: 'all', label: '', navigateUrl: '' })).toBe('');
  });

  it('should return label from resultFormatter', () => {
    const item: SearchResultItem = {
      type: 'artist',
      label: 'Test Artist',
      navigateUrl: '/artist/1',
    };
    expect(component.resultFormatter(item)).toBe('Test Artist');
  });

  describe('onSelect', () => {
    it('should navigate to the selected item URL and clear query', () => {
      const routerSpy = vi.spyOn(component['router'], 'navigate');
      const item: SearchResultItem = {
        type: 'artist',
        label: 'Test Artist',
        navigateUrl: '/artist/123',
      };

      component.query.set('test');

      ngZone.run(() => {
        component.onSelect({ item, preventDefault: vi.fn() });
      });

      expect(component.query()).toBe('');
      expect(routerSpy).toHaveBeenCalledWith(['/artist/123']);
      expect(googleAnalyticsServiceSpy.pageView).toHaveBeenCalledWith(
        '/recherche?q=test',
        'Recherche'
      );
      expect(googleAnalyticsServiceSpy.event).toHaveBeenCalledWith(
        'search_suggestion_click',
        'search',
        'artist'
      );
    });

    it('should navigate to "all results" without a page view', () => {
      const routerSpy = vi.spyOn(component['router'], 'navigate');
      const item: SearchResultItem = {
        type: 'all',
        label: '',
        navigateUrl: '/search/test',
      };

      ngZone.run(() => {
        component.onSelect({ item, preventDefault: vi.fn() });
      });

      expect(routerSpy).toHaveBeenCalledWith(['/search/test']);
      expect(googleAnalyticsServiceSpy.pageView).not.toHaveBeenCalled();
    });
  });

  describe('getQuerystr', () => {
    it('should return the query string encoded', () => {
      component.query.set('test query');
      expect(component.getQuerystr()).toEqual(encodeURIComponent('test query'));
    });
  });

  describe('onSubmit', () => {
    let routerSpy: ReturnType<typeof vi.spyOn>;
    let dismissSpy: ReturnType<typeof vi.spyOn>;
    let activeDescendantValue: string | null;

    beforeEach(() => {
      routerSpy = vi.spyOn(component['router'], 'navigate');
      dismissSpy = vi.spyOn(component.typeaheadInstance, 'dismissPopup');
      activeDescendantValue = null;
      Object.defineProperty(component.typeaheadInstance, 'activeDescendant', {
        get: () => activeDescendantValue,
        set: (v: string | null) => {
          activeDescendantValue = v;
        },
        configurable: true,
      });
    });

    it('should navigate to /search/:query when query >= 2 chars and no active typeahead item', () => {
      component.query.set('rock');

      ngZone.run(() => {
        component.onSubmit();
      });

      expect(dismissSpy).toHaveBeenCalled();
      expect(routerSpy).toHaveBeenCalledWith(['/search', 'rock']);
    });

    it('should navigate without the slash of a name such as "ac/dc"', () => {
      component.query.set('ac/dc');

      ngZone.run(() => {
        component.onSubmit();
      });

      expect(routerSpy).toHaveBeenCalledWith(['/search', 'ac dc']);
    });

    it('should not navigate when query is less than 2 chars', () => {
      component.query.set('a');

      ngZone.run(() => {
        component.onSubmit();
      });

      expect(routerSpy).not.toHaveBeenCalled();
      expect(dismissSpy).not.toHaveBeenCalled();
      expect(component.query()).toBe('a');
    });

    it('should not navigate when a typeahead item is active', () => {
      component.query.set('rock');
      activeDescendantValue = 'ngb-typeahead-0-0';

      ngZone.run(() => {
        component.onSubmit();
      });

      expect(routerSpy).not.toHaveBeenCalled();
      expect(dismissSpy).not.toHaveBeenCalled();
      expect(component.query()).toBe('rock');
    });

    it('should trim whitespace from query before navigating', () => {
      component.query.set('  rock  ');

      ngZone.run(() => {
        component.onSubmit();
      });

      expect(dismissSpy).toHaveBeenCalled();
      expect(routerSpy).toHaveBeenCalledWith(['/search', 'rock']);
    });
  });

  describe('search of the page', () => {
    const input = (): HTMLInputElement => fixture.nativeElement.querySelector('input');
    const navigate = async (url: string): Promise<void> => {
      await ngZone.run(() => TestBed.inject(Router).navigateByUrl(url));
      fixture.detectChanges();
      await fixture.whenStable();
    };

    it('should write the search of the page, to be changed', async () => {
      await navigate('/search/queen%20live?type=albums');

      expect(component.query()).toBe('queen live');
      expect(input().value).toBe('queen live');
    });

    it('should keep what was typed, slash included', async () => {
      component.query.set('ac/dc');

      await navigate('/search/ac%20dc');

      expect(component.query()).toBe('ac/dc');
    });

    it('should empty the bar on the other pages', async () => {
      await navigate('/search/queen');
      await navigate('/test');

      expect(component.query()).toBe('');
    });
  });

  describe('searchTypeahead', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    const search = async (term: string): Promise<SearchResultItem[]> => {
      const input$ = new Subject<string>();
      let results: readonly SearchResultItem[] = [];
      component.searchTypeahead(input$).subscribe(r => (results = r));
      input$.next(term);
      await vi.advanceTimersByTimeAsync(350);
      return [...results];
    };

    it('should ignore a single letter', async () => {
      expect(await search('a')).toEqual([]);
      expect(searchServiceMock.suggestions).not.toHaveBeenCalled();
    });

    it('should keep the order of the API, after the link to all results', async () => {
      const results = await search('ann');

      expect(searchServiceMock.suggestions).toHaveBeenCalledWith('ann', 'en');
      expect(
        results.map(({ type, label, detail, navigateUrl }) => [type, label, detail, navigateUrl])
      ).toEqual([
        ['all', 'ann', undefined, '/search/ann'],
        ['playlist', 'The ’80s', undefined, '/explore/annees-80'],
        ['artist', 'Anne Sila', undefined, '/artist/12'],
        ['album', 'Les années', 'Calogero', '/playlist/56'],
      ]);
      expect(results[1].imageUrl).toContain('/covers/art/annees-80.svg');
    });

    it('should tell the kind of each suggestion', async () => {
      const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
      input.value = 'ann';
      input.dispatchEvent(new Event('input'));
      await vi.advanceTimersByTimeAsync(350);
      fixture.detectChanges();

      const kinds = [
        ...fixture.nativeElement.querySelectorAll('.search-result-item .search-result-sublabel'),
      ].map((kind: HTMLElement) => kind.textContent?.trim());
      expect(kinds).toEqual(['Playlist', 'Artist', 'Album · Calogero']);
      expect(fixture.nativeElement.querySelectorAll('.search-result-img--round')).toHaveLength(1);
    });

    it('should return an empty array on search error', async () => {
      (searchServiceMock.suggestions as ReturnType<typeof vi.fn>).mockReturnValue(
        throwError(() => new Error('network error'))
      );

      expect(await search('te')).toEqual([]);
    });
  });
});
