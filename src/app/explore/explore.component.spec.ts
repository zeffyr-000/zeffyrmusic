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
    prochain_affichage: 0,
    pictogramme: 'guitare-electrique',
    ton: 1,
    artistes: [],
    nb_titres: 50,
    remplace: [],
    date_creation: 0,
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

const DATA: PlaylistsThematiques = {
  playlists: [
    playlist({ identifiant: 'ca-cartonne', actualisation: 'flux', tags: ['pop', 'rap'] }),
    playlist({ identifiant: 'pop-rock', date_maj: NOW - 20 * DAY }),
    playlist({ identifiant: 'annees-80', date_maj: NOW - 2 * DAY, tags: ['annees-80'] }),
    playlist({ identifiant: 'noel', actualisation: 'saisonniere', tags: ['fetes'] }),
    playlist({ identifiant: 'ete', actualisation: 'saisonniere', tags: ['fetes', 'pop'] }),
    playlist({ identifiant: 'tout-frais', actualisation: 'flux' }),
  ],
  tags: [
    tag({ tag: 'pop', nombre: 3 }),
    tag({ tag: 'rap', libelle: { fr: 'Rap', en: 'Rap' } }),
    tag({ tag: 'annees-80', filtre_affiche: false }),
  ],
  aussi: ['tout-frais'],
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

  function testIds(selector: string): string[] {
    return Array.from(
      fixture.nativeElement.querySelectorAll(selector) as NodeListOf<HTMLElement>
    ).map(element => element.getAttribute('href') ?? '');
  }

  it('should split the playlists into sections, each playlist at most once', async () => {
    await setup();

    const sections = component.sections();
    expect(sections?.deSaison.map(p => p.identifiant)).toEqual(['tout-frais']);
    expect(sections?.tops.map(p => p.identifiant)).toEqual(['ca-cartonne']);
    // Most recent first; seasonal playlists outside their period are left out
    expect(sections?.misesAJour.map(p => p.identifiant)).toEqual(['annees-80', 'pop-rock']);
    expect(component.isLoading()).toBe(false);
  });

  it('should render the sections and link the cards to /explore/:identifiant', async () => {
    await setup();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('[data-testid="explore-section-saison"]')).not.toBeNull();
    expect(element.querySelector('[data-testid="explore-section-tops"]')).not.toBeNull();
    expect(testIds('[data-testid="playlist-thematique-card"]')).toEqual([
      '/explore/tout-frais',
      '/explore/ca-cartonne',
      '/explore/annees-80',
      '/explore/pop-rock',
    ]);
  });

  it('should draw each card cover from the catalogue fields, hidden from screen readers', async () => {
    await setup();

    const covers = Array.from(
      fixture.nativeElement.querySelectorAll(
        '[data-testid="playlist-thematique-card"] app-playlist-cover'
      ) as NodeListOf<HTMLElement>
    );
    expect(covers).toHaveLength(4);
    expect(covers[0].classList).toContain('card-img-top');
    expect(covers[0].classList).toContain('cover-flat');
    expect(covers[0].getAttribute('aria-hidden')).toBe('true');
    expect(covers[0].querySelector('.cover-title')?.textContent?.trim()).toBe('Pop Rock');
    expect(covers[0].querySelector('.cover-pictogram')).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="playlist-thematique-card"] img')
    ).toBeNull();
  });

  it('should offer only the tags flagged as filters', async () => {
    await setup();

    const filters = fixture.nativeElement.querySelectorAll('[data-testid="explore-filter"]');
    expect(component.filterTags().map(t => t.tag)).toEqual(['pop', 'rap']);
    expect(filters).toHaveLength(2);
  });

  it('should show every playlist with the tag of the URL, seasonal ones included', async () => {
    await setup(of(DATA), 'pop');

    expect(component.filtered().map(p => p.identifiant)).toEqual([
      'ca-cartonne',
      'pop-rock',
      'ete',
      'tout-frais',
    ]);
    expect(
      fixture.nativeElement.querySelector('[data-testid="explore-section-saison"]')
    ).toBeNull();
    expect(testIds('[data-testid="playlist-thematique-card"]')).toHaveLength(4);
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

  it('should badge new playlists first, then recently updated ones', async () => {
    await setup();

    expect(component.badge(playlist({ date_creation: NOW - 5 * DAY, date_maj: NOW }))).toBe(
      'nouveau'
    );
    expect(component.badge(playlist({ date_creation: NOW - 40 * DAY, date_maj: NOW - DAY }))).toBe(
      'mise_a_jour'
    );
    expect(component.badge(playlist({ date_maj: NOW - 10 * DAY }))).toBeNull();
    expect(component.badge(playlist({ date_maj: 0 }))).toBeNull();
  });

  it('should badge seasonal playlists whose window opens within 30 days', async () => {
    await setup();

    expect(component.badge(playlist({ prochain_affichage: NOW + 10 * DAY, date_maj: NOW }))).toBe(
      'bientot'
    );
    expect(component.badge(playlist({ prochain_affichage: NOW + 40 * DAY, date_maj: NOW }))).toBe(
      'mise_a_jour'
    );
    expect(
      component.badge(playlist({ prochain_affichage: NOW - DAY, date_maj: NOW - 20 * DAY }))
    ).toBeNull();
  });

  it('should display texts in the active language', async () => {
    await setup();

    expect(component.text({ fr: 'Années 80', en: 'The ’80s' })).toBe('The ’80s');
  });

  it('should set the SEO metadata with noindex and remove it on destroy', async () => {
    await setup();

    expect(TestBed.inject(Title).getTitle()).toBe(
      'Explore: a playlist for every moment - Zeffyr Music'
    );
    expect(meta.updateTag).toHaveBeenCalledWith({ name: 'robots', content: 'noindex' });
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      `${environment.URL_BASE}explore`
    );
    expect(googleAnalytics.pageView).toHaveBeenCalledWith('/explore', expect.any(String));

    fixture.destroy();
    expect(meta.removeTag).toHaveBeenCalledWith('name="robots"');
  });

  it('should show the unavailable state when the request fails', async () => {
    await setup(throwError(() => new Error('500')));

    expect(component.isLoading()).toBe(false);
    expect(component.sections()).toBeNull();
    expect(fixture.nativeElement.querySelector('.empty-state')).not.toBeNull();
  });

  it('should ignore an unexpected response body', async () => {
    await setup(of({} as PlaylistsThematiques));

    expect(component.data()).toBeNull();
    expect(component.filterTags()).toEqual([]);
  });
});
