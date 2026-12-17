import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, UrlSegment } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { of, throwError } from 'rxjs';
import { HomeAlbum, HomeInit } from '../models/album.model';
import { HomeComponent } from './home.component';
import { NO_ERRORS_SCHEMA, PLATFORM_ID } from '@angular/core';
import { getTranslocoTestingProviders } from '../transloco-testing';
import { provideHttpTesting } from '../testing/http-testing';

describe('HomeComponent', () => {
  function runCommonTests() {
    it('should set isLoading to false after http request', () => {
      vi.spyOn(component['initService'], 'getHomeInit').mockReturnValue(of({ top_albums: [] }));
      component.ngOnInit();
      expect(component.isLoading()).toBe(false);
    });

    it('should set listTopAlbums after http request', () => {
      const data: HomeInit = {
        top_albums: [
          { id: '2', titre: 'Titre Album 2', description: 'Description Album 2', url_image: '' },
        ],
      };
      vi.spyOn(component['initService'], 'getHomeInit').mockReturnValue(of(data));
      component.ngOnInit();
      expect(component['listTopAlbums']()).toEqual(data.top_albums);
    });

    it('should give the home page its thematic playlists and the first six albums', () => {
      const album = (id: string): HomeAlbum => ({ id, titre: id, description: '', url_image: '' });
      const explore = { une: null, aussi: [], rangee: [], nb_playlists: 75 };
      const data: HomeInit = {
        top_albums: ['1', '2', '3', '4', '5', '6', '7'].map(album),
        explore,
      };
      vi.spyOn(component['initService'], 'getHomeInit').mockReturnValue(of(data));
      component.ngOnInit();
      expect(component.explore()).toEqual(explore);
      expect(component.homeAlbums().map(a => a.id)).toEqual(['1', '2', '3', '4', '5', '6']);
    });

    it('should set isLoading to false after http request error', () => {
      vi.spyOn(component['initService'], 'getHomeInit').mockReturnValue(
        throwError(() => new Error('Test error'))
      );
      component.ngOnInit();
      expect(component.isLoading()).toBe(false);
    });

    it.each([
      ['albums', 'albums'],
      ['not-albums', 'home'],
    ])('should set page correctly when url segment is "%s"', (segment, expectedPage) => {
      route.snapshot.url = [new UrlSegment(segment, {})];
      component.ngOnInit();
      expect(component['page']).toEqual(expectedPage);
    });
  }

  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let route: ActivatedRoute;

  describe('Browser rendering', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let titleService: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let metaService: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let googleAnalyticsService: any;
    let translocoService: TranslocoService;

    beforeEach(async () => {
      titleService = { setTitle: vi.fn(), getTitle: vi.fn().mockReturnValue('Test Title') };
      metaService = { updateTag: vi.fn() };
      googleAnalyticsService = { pageView: vi.fn() };

      await TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        imports: [HomeComponent],
        providers: [
          getTranslocoTestingProviders(),
          { provide: Title, useValue: titleService },
          { provide: Meta, useValue: metaService },
          { provide: GoogleAnalyticsService, useValue: googleAnalyticsService },
          { provide: ActivatedRoute, useValue: { snapshot: { url: [] } } },
          { provide: PLATFORM_ID, useValue: 'browser' },
          ...provideHttpTesting(),
        ],
      }).compileComponents();

      translocoService = TestBed.inject(TranslocoService);
      translocoService.setDefaultLang('en');
    });

    beforeEach(() => {
      fixture = TestBed.createComponent(HomeComponent);
      component = fixture.componentInstance;
      route = TestBed.inject(ActivatedRoute);
      fixture.detectChanges();
    });

    runCommonTests();

    it('should set title and meta tags on init in browser', () => {
      vi.spyOn(component['initService'], 'getHomeInit').mockReturnValue(of({ top_albums: [] }));
      component.ngOnInit();
      expect(titleService.setTitle).toHaveBeenCalledWith(
        'Écoutez de la Musique Gratuite et Sans Pub - ZeffyrMusic'
      );
      expect(metaService.updateTag).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'description',
        })
      );
      expect(googleAnalyticsService.pageView).toHaveBeenCalledWith('/', 'Test Title');
    });
  });

  describe('Server rendering', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let titleService: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let metaService: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let googleAnalyticsService: any;
    let translocoService: TranslocoService;

    beforeEach(async () => {
      titleService = { setTitle: vi.fn(), getTitle: vi.fn().mockReturnValue('Test Title') };
      metaService = { updateTag: vi.fn() };
      googleAnalyticsService = { pageView: vi.fn() };

      await TestBed.configureTestingModule({
        schemas: [NO_ERRORS_SCHEMA],
        imports: [HomeComponent],
        providers: [
          getTranslocoTestingProviders(),
          { provide: Title, useValue: titleService },
          { provide: Meta, useValue: metaService },
          { provide: GoogleAnalyticsService, useValue: googleAnalyticsService },
          { provide: ActivatedRoute, useValue: { snapshot: { url: [] } } },
          { provide: PLATFORM_ID, useValue: 'server' },
          ...provideHttpTesting(),
        ],
      }).compileComponents();

      translocoService = TestBed.inject(TranslocoService);
      translocoService.setDefaultLang('en');
    });

    beforeEach(() => {
      fixture = TestBed.createComponent(HomeComponent);
      component = fixture.componentInstance;
      route = TestBed.inject(ActivatedRoute);
      fixture.detectChanges();
    });

    runCommonTests();

    it('should set title and meta tags on init in server but not call GA', () => {
      vi.spyOn(component['initService'], 'getHomeInit').mockReturnValue(of({ top_albums: [] }));
      component.ngOnInit();
      expect(titleService.setTitle).toHaveBeenCalledWith(
        'Écoutez de la Musique Gratuite et Sans Pub - ZeffyrMusic'
      );
      expect(metaService.updateTag).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'description',
        })
      );

      expect(googleAnalyticsService.pageView).not.toHaveBeenCalled();
    });

    it('should render empty lists instead of throwing when the API body is malformed', () => {
      vi.spyOn(component['initService'], 'getHomeInit').mockReturnValue(of({} as HomeInit));

      expect(() => component.ngOnInit()).not.toThrow();

      expect(component.isLoading()).toBe(false);
      expect(component.homeAlbums()).toEqual([]);
      expect(component.explore()).toBeNull();
      expect(component.listTopAlbums()).toEqual([]);
    });
  });
});
