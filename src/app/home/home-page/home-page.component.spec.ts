import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { HomeAlbum } from '../../models/album.model';
import { HomeExplore, PlaylistThematiqueCard } from '../../models/playlist-thematique.model';
import { AuthStore } from '../../store';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { HomePageComponent } from './home-page.component';

function card(identifiant: string, fr: string, en = fr): PlaylistThematiqueCard {
  return {
    identifiant,
    famille: 'moments',
    titre: { fr, en },
    accroche: { fr: `Accroche ${fr}`, en: `Tagline ${en}` },
    pictogramme: 'sapin',
    ton: 0,
    artiste: '',
  };
}

const EXPLORE: HomeExplore = {
  une: card('noel-en-chansons', 'Noël en chansons', 'Christmas in Song'),
  aussi: [card('cocooning', 'Cocooning'), card('tout-frais', 'Tout frais', 'Fresh Out')],
  rangee: [card('ca-cartonne', 'Ça cartonne'), card('annees-80', 'Années 80')],
  nb_playlists: 75,
};
const ALBUMS: HomeAlbum[] = [
  {
    id: '1',
    id_playlist: '100',
    titre: 'Brel',
    artiste: 'Ycare',
    description: '',
    url_image: 'a.jpg',
  },
];

describe('HomePageComponent', () => {
  let fixture: ComponentFixture<HomePageComponent>;
  let element: HTMLElement;
  const isAuthenticated = signal(false);

  const text = (selector: string): string =>
    (element.querySelector(selector)?.textContent ?? '').replaceAll(/\s+/g, ' ').trim();
  const hrefs = (selector: string): (string | null)[] =>
    Array.from(element.querySelectorAll(selector), link => link.getAttribute('href'));

  function render(explore: HomeExplore | null = EXPLORE, lang = 'fr', isLoading = false): void {
    TestBed.inject(TranslocoService).setActiveLang(lang);
    fixture = TestBed.createComponent(HomePageComponent);
    fixture.componentRef.setInput('explore', explore);
    fixture.componentRef.setInput('albums', ALBUMS);
    fixture.componentRef.setInput('isLoading', isLoading);
    fixture.detectChanges();
    element = fixture.nativeElement;
  }

  beforeEach(async () => {
    isAuthenticated.set(false);
    await TestBed.configureTestingModule({
      imports: [HomePageComponent],
      providers: [
        getTranslocoTestingProviders(),
        provideRouter([]),
        { provide: AuthStore, useValue: { isAuthenticated, pseudo: signal('Nathalie') } },
      ],
    }).compileComponents();
  });

  it('should keep the same H1 all year for visitors, without library links', () => {
    render();
    expect(text('h1')).toContain('Musique gratuite et sans pub');
    expect(element.querySelector('.home-library')).toBeNull();
  });

  it('should greet a member and link to the library', () => {
    isAuthenticated.set(true);
    render();
    expect(text('h1')).toBe('Bonjour Nathalie');
    expect(hrefs('.home-library a')).toEqual(['/like', '/my-selection', '/my-playlists']);
  });

  it('should show the featured playlist and the current ones', () => {
    render();
    expect(text('[data-testid=featured-playlist] h2')).toBe('Noël en chansons');
    expect(element.querySelectorAll('[data-testid=current-playlist]')).toHaveLength(2);
  });

  it('should show one titled cover per family and count the playlists of Explore', () => {
    render();
    expect(hrefs('[data-testid=home-families] a')).toEqual([
      '/explore/ca-cartonne',
      '/explore/annees-80',
    ]);
    expect(element.querySelector('[data-testid=home-families] .row-tagline')).toBeNull();
    expect(text('.home-more-families')).toContain('Explorer les 75 playlists');
  });

  it('should rank the albums and link them to their playlist', () => {
    render();
    expect(hrefs('[data-testid=home-album]')).toEqual(['/playlist/100']);
    expect(text('.home-album-rank')).toBe('1');
    expect(hrefs('.home-more')).toEqual(['/explore', '/albums']);
  });

  it('should present the site in three points, whatever the playlists', () => {
    render(null);
    const points = Array.from(element.querySelectorAll('[data-testid=home-about] h3'), title =>
      title.textContent?.trim()
    );
    expect(points).toEqual([
      'En accès libre',
      'Des playlists pour chaque moment',
      'Le top des albums',
    ]);
    expect(text('[data-testid=home-about]')).toContain('Rap, pop, années 80');
  });

  it('should not present the site to a member', () => {
    isAuthenticated.set(true);
    render();
    expect(element.querySelector('[data-testid=home-about]')).toBeNull();
  });

  it('should still show the albums when no thematic playlist is available', () => {
    render(null);
    expect(element.querySelector('[data-testid=featured-playlist]')).toBeNull();
    expect(element.querySelector('[data-testid=home-families]')).toBeNull();
    expect(element.querySelectorAll('[data-testid=home-album]')).toHaveLength(1);
  });

  it('should show a skeleton below the H1 while loading', () => {
    render(null, 'fr', true);
    expect(element.querySelector('app-skeleton-card')).not.toBeNull();
    expect(element.querySelector('h1')).not.toBeNull();
    expect(element.querySelector('[data-testid=home-album]')).toBeNull();
  });
});
