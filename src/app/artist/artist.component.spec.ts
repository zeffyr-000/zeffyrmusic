import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslocoService } from '@jsverse/transloco';
import { FontAwesomeTestingModule } from '@fortawesome/angular-fontawesome/testing';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { PLATFORM_ID } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ArtistComponent } from './artist.component';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ArtistService } from '../services/artist.service';
import { getTranslocoTestingProviders } from '../transloco-testing';
import { environment } from '../../environments/environment';
import { ArtistData, RelatedArtist } from '../models/artist.model';
import { Album } from '../models/album.model';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthStore } from '../store';

describe('ArtistComponent', () => {
  let component: ArtistComponent;
  let fixture: ComponentFixture<ArtistComponent>;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  let activatedRoute: ActivatedRoute;
  let titleService: Title;
  let metaService: Meta;
  let googleAnalyticsService: GoogleAnalyticsService;
  let translocoService: TranslocoService;
  let artistServiceMock: Partial<ArtistService>;
  let modalServiceMock: Partial<NgbModal>;

  const relatedArtists: RelatedArtist[] = [
    { id_artiste: 45, nom: 'Justice', id_artiste_deezer: 293 },
    { id_artiste: 78, nom: 'Kavinsky', id_artiste_deezer: 456 },
  ];

  const albumBase: Album = {
    artist: 'Test Artist',
    id_playlist: '',
    img_big: '',
    title: '',
    titre: '',
    year_release: 2000,
  };

  const data: ArtistData = {
    nom: 'Test Artist',
    id_artiste_deezer: '123',
    id_artist: '1',
    list_albums: [],
    biography_fr: 'Biographie en français',
    biography_en: 'Biography in English',
    related_artists: relatedArtists,
  };

  describe('In browser environment', () => {
    beforeEach(async () => {
      artistServiceMock = {
        getArtist: vi.fn().mockReturnValue(of(data)),
      };

      modalServiceMock = {
        open: vi.fn(),
      };

      await TestBed.configureTestingModule({
        imports: [ArtistComponent, FontAwesomeTestingModule],
        providers: [
          getTranslocoTestingProviders(),
          { provide: ArtistService, useValue: artistServiceMock },
          { provide: NgbModal, useValue: modalServiceMock },
          { provide: PLATFORM_ID, useValue: 'browser' },
          {
            provide: ActivatedRoute,
            useValue: {
              params: of({ id_artist: '1' }),
              snapshot: {
                paramMap: {
                  get: () => '1',
                },
                url: ['artist', '1'],
              },
            },
          },
          {
            provide: Title,
            useValue: {
              setTitle: vi.fn(),
              getTitle: vi.fn().mockReturnValue('Test Title'),
            },
          },
          {
            provide: Meta,
            useValue: {
              updateTag: vi.fn(),
            },
          },
          {
            provide: GoogleAnalyticsService,
            useValue: {
              pageView: vi.fn(),
            },
          },
        ],
        schemas: [NO_ERRORS_SCHEMA],
      }).compileComponents();

      translocoService = TestBed.inject(TranslocoService);
      translocoService.setDefaultLang('en');

      fixture = TestBed.createComponent(ArtistComponent);
      component = fixture.componentInstance;
      activatedRoute = TestBed.inject(ActivatedRoute);
      titleService = TestBed.inject(Title);
      metaService = TestBed.inject(Meta);
      googleAnalyticsService = TestBed.inject(GoogleAnalyticsService);

      fixture.detectChanges();
    });

    it('should set title and track pageview on init', () => {
      component.initLoad();
      expect(titleService.setTitle).toHaveBeenCalledWith(
        translocoService.translate('title_artist', { artist: 'Test Artist' })
      );
      expect(googleAnalyticsService.pageView).toHaveBeenCalledWith('/artist/1', 'Test Title');
    });

    it('should set isAvailable to false when artist name is not provided', () => {
      const emptyData = {};

      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(emptyData));

      component.initLoad();
      expect(component.isAvailable()).toBe(false);
    });

    it('should set isAvailable to true when artist name is provided', () => {
      component.initLoad();

      expect(component.isAvailable()).toBe(true);
    });

    it('should populate biography signals from API data', () => {
      component.initLoad();

      expect(component.biographyFr()).toBe('Biographie en français');
      expect(component.biographyEn()).toBe('Biography in English');
    });

    it('should populate related artists from API data', () => {
      component.initLoad();

      expect(component.relatedArtists()).toEqual(relatedArtists);
      expect(component.relatedArtists()).toHaveLength(2);
    });

    it('should return English biography when language is en', () => {
      const authStore = TestBed.inject(AuthStore);
      authStore.setLanguage('en');
      component.initLoad();

      expect(component.biography()).toBe('Biography in English');
    });

    it('should return French biography when language is fr', () => {
      const authStore = TestBed.inject(AuthStore);
      authStore.setLanguage('fr');
      component.initLoad();

      expect(component.biography()).toBe('Biographie en français');
    });

    it('should return empty string when no biography is available in any language', () => {
      const dataWithoutBio: ArtistData = {
        ...data,
        biography_fr: '',
        biography_en: '',
      };
      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(dataWithoutBio));
      TestBed.inject(AuthStore).setLanguage('fr');

      component.initLoad();

      expect(component.biography()).toBe('');
    });

    it('should fall back to the English biography and source when French is missing', () => {
      const englishUrl = 'https://en.wikipedia.org/wiki/Test_Artist';
      artistServiceMock.getArtist = vi.fn().mockReturnValue(
        of({
          ...data,
          biography_fr: '',
          biography_url_fr: '',
          biography_url_en: englishUrl,
        })
      );
      TestBed.inject(AuthStore).setLanguage('fr');

      component.initLoad();

      expect(component.biography()).toBe('Biography in English');
      expect(component.biographyUrl()).toBe(englishUrl);
      expect(component.biographySource()).toBe('Wikipedia');
    });

    it('should not fall back to the French biography when English is missing', () => {
      artistServiceMock.getArtist = vi.fn().mockReturnValue(
        of({
          ...data,
          biography_en: '',
          biography_url_fr: 'https://fr.wikipedia.org/wiki/Test_Artist',
          biography_url_en: '',
        })
      );
      TestBed.inject(AuthStore).setLanguage('en');

      component.initLoad();

      expect(component.biography()).toBe('');
      expect(component.biographySource()).toBe('');
    });

    it('should handle empty related_artists array', () => {
      const dataWithoutRelated: ArtistData = {
        ...data,
        related_artists: [],
      };
      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(dataWithoutRelated));

      component.initLoad();

      expect(component.relatedArtists()).toEqual([]);
    });

    it('should open share modal when openShareModal is called', () => {
      const mockTemplate = {} as unknown;

      component.openShareModal(mockTemplate as never);

      expect(modalServiceMock.open).toHaveBeenCalledWith(mockTemplate, {
        centered: true,
        size: 'md',
      });
    });

    it('should truncate biography when longer than 120 characters', () => {
      const longBio = 'A'.repeat(200);
      const dataWithLongBio: ArtistData = {
        ...data,
        biography_en: longBio,
      };
      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(dataWithLongBio));
      const authStore = TestBed.inject(AuthStore);
      authStore.setLanguage('en');

      component.initLoad();

      expect(component.biographyNeedsTruncation()).toBe(true);
      expect(component.biographyTruncated().length).toBeLessThan(longBio.length);
      expect(component.biographyTruncated().endsWith('…')).toBe(true);
    });

    it('should truncate at word boundary when biography contains spaces', () => {
      const longBio =
        'This is a long biography that contains multiple words and should be truncated at a word boundary to avoid cutting words in half';
      const dataWithLongBio: ArtistData = {
        ...data,
        biography_en: longBio,
      };
      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(dataWithLongBio));
      const authStore = TestBed.inject(AuthStore);
      authStore.setLanguage('en');

      component.initLoad();

      expect(component.biographyNeedsTruncation()).toBe(true);
      const truncated = component.biographyTruncated();
      // Should end with ellipsis and not cut a word in half
      expect(truncated.endsWith('…')).toBe(true);
      // The character before ellipsis should be a letter (end of word), not a space
      const charBeforeEllipsis = truncated.charAt(truncated.length - 2);
      expect(charBeforeEllipsis).not.toBe(' ');
    });

    it('should truncate at 120 characters when biography has no spaces', () => {
      const longBioNoSpaces = 'A'.repeat(200);
      const dataWithLongBio: ArtistData = {
        ...data,
        biography_en: longBioNoSpaces,
      };
      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(dataWithLongBio));
      const authStore = TestBed.inject(AuthStore);
      authStore.setLanguage('en');

      component.initLoad();

      expect(component.biographyNeedsTruncation()).toBe(true);
      // Should be 120 chars + ellipsis = 121
      expect(component.biographyTruncated()).toHaveLength(121);
      expect(component.biographyTruncated()).toBe('A'.repeat(120) + '…');
    });

    it('should not truncate biography when shorter than 120 characters', () => {
      const shortBio = 'Short biography';
      const dataWithShortBio: ArtistData = {
        ...data,
        biography_en: shortBio,
      };
      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(dataWithShortBio));
      const authStore = TestBed.inject(AuthStore);
      authStore.setLanguage('en');

      component.initLoad();

      expect(component.biographyNeedsTruncation()).toBe(false);
      expect(component.biographyTruncated()).toBe(shortBio);
    });

    describe('multi-paragraph biography', () => {
      const multiParagraphBio =
        'Short intro.\n\nThe second paragraph is long enough to push the whole biography past the preview limit of one hundred and twenty characters.';

      beforeEach(() => {
        artistServiceMock.getArtist = vi
          .fn()
          .mockReturnValue(of({ ...data, biography_en: multiParagraphBio }));
        TestBed.inject(AuthStore).setLanguage('en');
      });

      it('should keep paragraphs in the full biography', () => {
        component.initLoad();

        expect(component.biography()).toBe(multiParagraphBio);
      });

      it('should flatten line breaks in the truncated preview', () => {
        component.initLoad();

        const preview = component.biographyTruncated();
        expect(component.biographyNeedsTruncation()).toBe(true);
        expect(preview).not.toMatch(/\n/);
        expect(preview.startsWith('Short intro. The second paragraph')).toBe(true);
        expect(preview.endsWith('…')).toBe(true);
      });

      it('should not need truncation when only the line breaks exceed the limit', () => {
        const bio = `${'A'.repeat(59)}\n\n${'B'.repeat(60)}`;
        artistServiceMock.getArtist = vi.fn().mockReturnValue(of({ ...data, biography_en: bio }));

        component.initLoad();

        expect(component.biographyNeedsTruncation()).toBe(false);
        expect(component.biographyTruncated()).toBe(`${'A'.repeat(59)} ${'B'.repeat(60)}`);
      });

      it('should strip line breaks from the meta description excerpt', () => {
        const translateSpy = vi.spyOn(translocoService, 'translate');

        component.initLoad();

        const bioCall = translateSpy.mock.calls.find(([key]) => key === 'description_artist_bio');
        const excerpt = (bioCall?.[1] as { description: string } | undefined)?.description ?? '';
        expect(excerpt.startsWith('Short intro. The second paragraph')).toBe(true);
        expect(excerpt).not.toMatch(/\n/);
        expect(metaService.updateTag).toHaveBeenCalledWith(
          expect.objectContaining({ name: 'description' })
        );
      });
    });

    describe('biography source', () => {
      const wikipediaUrl = 'https://en.wikipedia.org/wiki/Test_Artist';

      beforeEach(() => {
        TestBed.inject(AuthStore).setLanguage('en');
      });

      it('should expose Wikipedia as source for a wikipedia.org URL', () => {
        artistServiceMock.getArtist = vi
          .fn()
          .mockReturnValue(of({ ...data, biography_url_en: wikipediaUrl }));

        component.initLoad();

        expect(component.biographyUrl()).toBe(wikipediaUrl);
        expect(component.biographySource()).toBe('Wikipedia');
      });

      it('should expose Last.fm as source for a last.fm URL', () => {
        artistServiceMock.getArtist = vi
          .fn()
          .mockReturnValue(
            of({ ...data, biography_url_en: 'https://www.last.fm/music/Test+Artist/+wiki' })
          );

        component.initLoad();

        expect(component.biographySource()).toBe('Last.fm');
      });

      it('should follow the interface language', () => {
        artistServiceMock.getArtist = vi.fn().mockReturnValue(
          of({
            ...data,
            biography_url_fr: 'https://fr.wikipedia.org/wiki/Test_Artist',
            biography_url_en: '',
          })
        );
        const authStore = TestBed.inject(AuthStore);
        authStore.setLanguage('fr');

        component.initLoad();
        expect(component.biographySource()).toBe('Wikipedia');

        authStore.setLanguage('en');
        expect(component.biographySource()).toBe('');
      });

      it('should render the source link when the URL is provided', () => {
        artistServiceMock.getArtist = vi
          .fn()
          .mockReturnValue(of({ ...data, biography_url_en: wikipediaUrl }));

        component.initLoad();
        fixture.detectChanges();

        const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector(
          '[data-testid="artist-bio-source"]'
        );
        expect(link).not.toBeNull();
        expect(link?.getAttribute('href')).toBe(wikipediaUrl);
        expect(link?.getAttribute('target')).toBe('_blank');
        expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
        expect(link?.textContent?.trim()).toBe('Source: Wikipedia');
      });

      it('should not render the source link when the URL is empty', () => {
        artistServiceMock.getArtist = vi
          .fn()
          .mockReturnValue(of({ ...data, biography_url_en: '' }));

        component.initLoad();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('.artist-bio')).not.toBeNull();
        expect(fixture.nativeElement.querySelector('[data-testid="artist-bio-source"]')).toBeNull();
      });

      it('should not render the source link when the biography is empty', () => {
        artistServiceMock.getArtist = vi
          .fn()
          .mockReturnValue(of({ ...data, biography_en: '', biography_url_en: '' }));

        component.initLoad();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('[data-testid="artist-bio-source"]')).toBeNull();
      });
    });

    describe('album sort', () => {
      // API order: newest first
      const albums: Album[] = [
        { ...albumBase, id_playlist: '3', titre: 'Newest', year_release: 2020, popularity: 300 },
        { ...albumBase, id_playlist: '2', titre: 'Unmeasured', year_release: 2015, popularity: 0 },
        { ...albumBase, id_playlist: '1', titre: 'Hit', year_release: 2010, popularity: 900 },
        { ...albumBase, id_playlist: '0', titre: 'Oldest', year_release: 2005 },
      ];

      const renderedTitles = (): string[] =>
        Array.from(
          fixture.nativeElement.querySelectorAll(
            '[data-testid="album-title"]'
          ) as NodeListOf<HTMLElement>,
          el => el.textContent?.trim() ?? ''
        );

      const sortSelect = (): HTMLSelectElement | null =>
        fixture.nativeElement.querySelector('[data-testid="albums-sort"]');

      beforeEach(() => {
        artistServiceMock.getArtist = vi.fn().mockReturnValue(of({ ...data, list_albums: albums }));
        component.initLoad();
        fixture.detectChanges();
      });

      it('should keep the API chronological order by default', () => {
        expect(component.albumSort()).toBe('date');
        expect(sortSelect()?.value).toBe('date');
        expect(renderedTitles()).toEqual(['Newest', 'Unmeasured', 'Hit', 'Oldest']);
      });

      it('should sort by popularity and send unmeasured albums last in date order', () => {
        const select = sortSelect();
        expect(select).not.toBeNull();

        select!.value = 'popularity';
        select!.dispatchEvent(new Event('change'));
        fixture.detectChanges();

        expect(component.albumSort()).toBe('popularity');
        expect(renderedTitles()).toEqual(['Hit', 'Newest', 'Unmeasured', 'Oldest']);
      });

      it('should restore the chronological order', () => {
        component.onAlbumSortChange('popularity');
        component.onAlbumSortChange('date');
        fixture.detectChanges();

        expect(renderedTitles()).toEqual(['Newest', 'Unmeasured', 'Hit', 'Oldest']);
      });

      it('should fall back to date for an unknown value', () => {
        component.onAlbumSortChange('popularity');
        component.onAlbumSortChange('unknown');

        expect(component.albumSort()).toBe('date');
      });

      it('should hide the select when no album is measured', () => {
        artistServiceMock.getArtist = vi.fn().mockReturnValue(
          of({
            ...data,
            list_albums: albums.map(album => ({ ...album, popularity: 0 })),
          })
        );
        component.initLoad();
        fixture.detectChanges();

        expect(component.canSortAlbums()).toBe(false);
        expect(sortSelect()).toBeNull();
      });

      it('should hide the select for a single album', () => {
        artistServiceMock.getArtist = vi
          .fn()
          .mockReturnValue(of({ ...data, list_albums: [albums[2]] }));
        component.initLoad();
        fixture.detectChanges();

        expect(component.canSortAlbums()).toBe(false);
        expect(sortSelect()).toBeNull();
      });

      it('should reset to the chronological order on artist change', () => {
        component.onAlbumSortChange('popularity');

        component.ngOnInit();

        expect(component.albumSort()).toBe('date');
      });
    });

    it('should toggle biography expanded state', () => {
      expect(component.biographyExpanded()).toBe(false);

      component.toggleBiography();
      expect(component.biographyExpanded()).toBe(true);

      component.toggleBiography();
      expect(component.biographyExpanded()).toBe(false);
    });

    it('should reset state and scroll to top when navigating to a different artist', () => {
      // First, load an artist and expand biography
      artistServiceMock.getArtist = vi
        .fn()
        .mockReturnValue(
          of({ ...data, biography_url_en: 'https://en.wikipedia.org/wiki/Test_Artist' })
        );
      component.initLoad();
      component.toggleBiography();
      expect(component.biographyExpanded()).toBe(true);
      expect(component.name()).toBe('Test Artist');

      // Simulate navigation to a different artist
      const newArtistData: ArtistData = {
        nom: 'New Artist',
        id_artiste_deezer: '456',
        id_artist: '2',
        list_albums: [],
        biography_fr: 'Nouvelle bio',
        biography_en: 'New bio',
        related_artists: [],
      };
      artistServiceMock.getArtist = vi.fn().mockReturnValue(of(newArtistData));

      // Trigger params change (simulates navigation)
      component.ngOnInit();

      // State should be reset
      expect(component.biographyExpanded()).toBe(false);
      expect(component.name()).toBe('New Artist');
      expect(component.biographyUrlEn()).toBe('');
      expect(component.biographyUrlFr()).toBe('');
    });

    it('should handle API error and set loading/available states', () => {
      artistServiceMock.getArtist = vi
        .fn()
        .mockReturnValue(throwError(() => new Error('API Error')));

      component.initLoad();

      expect(component.isLoading()).toBe(false);
      expect(component.isAvailable()).toBe(false);
    });
  });

  describe('In server environment', () => {
    beforeEach(async () => {
      artistServiceMock = {
        getArtist: vi.fn().mockReturnValue(of(data)),
      };

      modalServiceMock = {
        open: vi.fn(),
      };

      await TestBed.configureTestingModule({
        imports: [ArtistComponent, FontAwesomeTestingModule],
        providers: [
          getTranslocoTestingProviders(),
          { provide: ArtistService, useValue: artistServiceMock },
          { provide: NgbModal, useValue: modalServiceMock },
          { provide: PLATFORM_ID, useValue: 'server' },
          {
            provide: ActivatedRoute,
            useValue: {
              params: of({ id_artist: '1' }),
              snapshot: {
                paramMap: {
                  get: () => '1',
                },
                url: ['artist', '1'],
              },
            },
          },
          {
            provide: Title,
            useValue: {
              setTitle: vi.fn(),
              getTitle: vi.fn().mockReturnValue('Test Title'),
            },
          },
          {
            provide: Meta,
            useValue: {
              updateTag: vi.fn(),
            },
          },
          {
            provide: GoogleAnalyticsService,
            useValue: {
              pageView: vi.fn(),
            },
          },
        ],
        schemas: [NO_ERRORS_SCHEMA],
      }).compileComponents();

      translocoService = TestBed.inject(TranslocoService);
      translocoService.setDefaultLang('en');

      fixture = TestBed.createComponent(ArtistComponent);
      component = fixture.componentInstance;
      activatedRoute = TestBed.inject(ActivatedRoute);
      titleService = TestBed.inject(Title);
      metaService = TestBed.inject(Meta);
      googleAnalyticsService = TestBed.inject(GoogleAnalyticsService);
      fixture.detectChanges();
    });

    it('should set og:url meta tag with environment.URL_BASE in server mode', () => {
      component.initLoad();
      expect(metaService.updateTag).toHaveBeenCalledWith(
        expect.objectContaining({
          property: 'og:url',
          content: `${environment.URL_BASE}artist/1`,
        })
      );
    });
  });
});
