import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { BehaviorSubject, of, throwError } from 'rxjs';
import type { MockedObject } from 'vitest';
import { ExploreComponent } from './explore.component';
import { PlaylistThematiqueService } from '../services/playlist-thematique.service';
import {
  PlaylistShelf,
  PlaylistThematique,
  PlaylistsThematiques,
  PlaylistThematiqueTag,
} from '../models/playlist-thematique.model';
import { getTranslocoTestingProviders } from '../transloco-testing';
import { createGoogleAnalyticsServiceMock } from '../testing/mock-factories';
import { environment } from 'src/environments/environment';

const NOW = Math.floor(Date.now() / 1000);
const DAY = 86400;

function playlist(overrides: Partial<PlaylistThematique>): PlaylistThematique {
  return {
    identifiant: 'pop-rock',
    id_playlist: 1,
    famille: 'genres',
    titre: { fr: 'Pop rock', en: 'Pop Rock' },
    accroche: { fr: 'Accroche', en: 'Hook' },
    tags: ['pop'],
    actualisation: 'rotation',
    affichage: { debut: '', fin: '' },
    artiste: '',
    pictogramme: 'guitare-electrique',
    ton: 1,
    artistes: [],
    nb_titres: 50,
    remplace: [],
    date_maj: NOW - 20 * DAY,
    ...overrides,
  };
}

function tag(overrides: Partial<PlaylistThematiqueTag>): PlaylistThematiqueTag {
  return {
    tag: 'pop',
    libelle: { fr: 'Pop', en: 'Pop' },
    type: 'genre',
    filtre_affiche: true,
    nombre: 1,
    ...overrides,
  };
}

function shelf(identifiant: string, playlists: string[]): PlaylistShelf {
  return {
    identifiant,
    titre: { fr: `Rayon ${identifiant}`, en: `Shelf ${identifiant}` },
    texte: { fr: 'Phrase', en: 'Sentence' },
    playlists,
  };
}

const DATA: PlaylistsThematiques = {
  playlists: [
    playlist({ identifiant: 'ca-cartonne', actualisation: 'flux', tags: ['pop', 'rap'] }),
    playlist({ identifiant: 'pop-rock', date_maj: NOW - 20 * DAY }),
    playlist({ identifiant: 'annees-80', date_maj: NOW - 2 * DAY, tags: ['annees-80'] }),
    playlist({ identifiant: 'noel', actualisation: 'saisonniere', tags: ['fetes'] }),
    playlist({ identifiant: 'ete', actualisation: 'saisonniere', tags: ['fetes', 'pop', 'chill'] }),
    playlist({ identifiant: 'tout-frais', actualisation: 'flux' }),
  ],
  tags: [
    tag({ tag: 'pop', nombre: 3 }),
    tag({ tag: 'rap', libelle: { fr: 'Rap', en: 'Rap' } }),
    tag({ tag: 'chill', libelle: { fr: 'Chill', en: 'Chilled' }, type: 'humeur' }),
    tag({ tag: 'annees-80', filtre_affiche: false }),
  ],
  rayons: [
    shelf('actu', ['tout-frais', 'ca-cartonne']),
    shelf('decennies', ['annees-80', 'inconnue']),
  ],
};

describe('ExploreComponent', () => {
  let fixture: ComponentFixture<ExploreComponent>;
  let component: ExploreComponent;
  let service: MockedObject<PlaylistThematiqueService>;
  let queryParams: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let meta: { updateTag: ReturnType<typeof vi.fn>; removeTag: ReturnType<typeof vi.fn> };
  let googleAnalytics: MockedObject<GoogleAnalyticsService>;

  async function setup(response = of(DATA), tagParam: string | null = null) {
    const params = convertToParamMap(tagParam ? { tag: tagParam } : {});
    queryParams = new BehaviorSubject(params);
    service = {
      getPlaylists: vi.fn().mockReturnValue(response),
    } as unknown as MockedObject<PlaylistThematiqueService>;
    meta = { updateTag: vi.fn(), removeTag: vi.fn() };
    googleAnalytics = createGoogleAnalyticsServiceMock();

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      imports: [ExploreComponent],
      providers: [
        getTranslocoTestingProviders(),
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: PlaylistThematiqueService, useValue: service },
        { provide: Meta, useValue: meta },
        { provide: GoogleAnalyticsService, useValue: googleAnalytics },
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParams, snapshot: { queryParamMap: params } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExploreComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  const element = (): HTMLElement => fixture.nativeElement;
  const hrefs = (selector: string): (string | null)[] =>
    Array.from(element().querySelectorAll(selector), link => link.getAttribute('href'));

  it('should show the shelves in the order of the API, without any featured panel', async () => {
    await setup();

    expect(component.isLoading()).toBe(false);
    expect(element().querySelector('[data-testid=featured-playlist]')).toBeNull();
    expect(
      Array.from(element().querySelectorAll('[data-testid^=explore-shelf-] h2'), h2 =>
        h2.textContent?.trim()
      )
    ).toEqual(['Shelf actu', 'Shelf decennies']);
    expect(hrefs('[data-testid=explore-shelf-actu] a')).toEqual([
      '/explore/tout-frais',
      '/explore/ca-cartonne',
    ]);
  });

  it('should skip a shelf playlist that the API does not serve', async () => {
    await setup();

    expect(hrefs('[data-testid=explore-shelf-decennies] a')).toEqual(['/explore/annees-80']);
  });

  it('should write the whole tagline of each playlist', async () => {
    await setup();

    expect(element().querySelectorAll('.row-tagline')).toHaveLength(3);
  });

  it('should offer only the genres as filters', async () => {
    await setup();

    expect(component.genres().map(t => t.tag)).toEqual(['pop', 'rap']);
    expect(element().querySelectorAll('[data-testid="explore-filter"]')).toHaveLength(2);
  });

  it('should show every playlist with the tag of the URL, seasonal ones included', async () => {
    await setup(of(DATA), 'pop');

    expect(component.filtered().map(p => p.identifiant)).toEqual([
      'ca-cartonne',
      'pop-rock',
      'ete',
      'tout-frais',
    ]);
    expect(element().querySelector('[data-testid^=explore-shelf-]')).toBeNull();
    expect(element().querySelector('[data-testid=explore-results] h2')?.textContent).toBe('Pop');
    expect(hrefs('[data-testid=explore-results] a')).toHaveLength(4);
  });

  it('should keep the addresses of the other tags working', async () => {
    await setup(of(DATA), 'chill');

    expect(component.filtered().map(p => p.identifiant)).toEqual(['ete']);
    expect(component.activeLabel()).toBe('Chilled');
  });

  it('should follow the tag when the query parameter changes', async () => {
    await setup();

    queryParams.next(convertToParamMap({ tag: 'rap' }));
    fixture.detectChanges();

    expect(component.activeTag()).toBe('rap');
    expect(component.filtered().map(p => p.identifiant)).toEqual(['ca-cartonne']);
  });

  it('should show an empty state when no playlist has the tag', async () => {
    await setup(of(DATA), 'inconnu');

    expect(component.filtered()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
  });

  it('should select one tag at a time and clear it on a second click', async () => {
    await setup(of(DATA), 'pop');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    component.selectTag('rap');
    expect(navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: { tag: 'rap' } })
    );

    component.selectTag('pop');
    expect(navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: { tag: null } })
    );

    component.selectTag(null);
    expect(navigate).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({ queryParams: { tag: null } })
    );
  });

  it('should label the playlists updated in the last week', async () => {
    await setup();

    expect(component.badge(playlist({ date_maj: NOW - DAY }))).toBe('playlists_badge_mise_a_jour');
    expect(component.badge(playlist({ date_maj: NOW - 10 * DAY }))).toBe('');
    expect(component.badge(playlist({ date_maj: 0 }))).toBe('');
  });

  it('should name the page', async () => {
    await setup();

    expect(element().querySelector('h1')?.textContent).toContain('Explore the 6 playlists');
  });

  it('should display texts in the active language', async () => {
    await setup();

    expect(component.text({ fr: 'Années 80', en: 'The ’80s' })).toBe('The ’80s');
  });

  it('should set the SEO metadata and stay open to search engines', async () => {
    await setup();

    expect(TestBed.inject(Title).getTitle()).toBe(
      'Explore: a playlist for every moment - Zeffyr Music'
    );
    expect(meta.updateTag).not.toHaveBeenCalledWith(expect.objectContaining({ name: 'robots' }));
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${environment.URL_BASE}explore`
    );
    expect(googleAnalytics.pageView).toHaveBeenCalledWith('/explore', expect.any(String));
  });

  it('should show the unavailable state when the request fails', async () => {
    await setup(throwError(() => new Error('500')));

    expect(component.isLoading()).toBe(false);
    expect(component.shelves()).toEqual([]);
    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
  });

  it('should ignore an unexpected response body', async () => {
    await setup(of({} as PlaylistsThematiques));

    expect(component.data()).toBeNull();
    expect(component.genres()).toEqual([]);
  });
});
