import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import type { MockedObject } from 'vitest';
import { SearchAnswer, SearchSection } from '../../models/search.model';
import { PlayerService } from '../../services/player.service';
import { SearchAnalyticsService } from '../../services/search-analytics.service';
import {
  createArtistAnswer,
  createMockVideos,
  createPlaylistCard,
  createSearchAlbum,
} from '../../testing/fixtures';
import { createPlayerServiceMock } from '../../testing/mock-factories';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { SearchSectionComponent } from './search-section.component';

describe('SearchSectionComponent', () => {
  let fixture: ComponentFixture<SearchSectionComponent>;
  let element: HTMLElement;
  let playerService: MockedObject<PlayerService>;
  let analytics: { resultClick: ReturnType<typeof vi.fn> };

  const render = (section: SearchSection, answers: SearchAnswer[] = []): void => {
    TestBed.inject(TranslocoService).setActiveLang('fr');
    fixture = TestBed.createComponent(SearchSectionComponent);
    fixture.componentRef.setInput('section', section);
    fixture.componentRef.setInput('answers', answers);
    fixture.detectChanges();
    element = fixture.nativeElement;
  };

  beforeEach(async () => {
    playerService = createPlayerServiceMock();
    analytics = { resultClick: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [SearchSectionComponent],
      providers: [
        getTranslocoTestingProviders(),
        provideRouter([{ path: '**', children: [] }]),
        { provide: PlayerService, useValue: playerService },
        { provide: SearchAnalyticsService, useValue: analytics },
      ],
    }).compileComponents();
  });

  it('should show the albums of the artist, without repeating the name', () => {
    render(
      {
        cle: 'albums_artiste',
        artiste: 'Queen',
        id_artiste: '5',
        nombre: 32,
        albums: [createSearchAlbum()],
      },
      [createArtistAnswer()]
    );

    element.querySelector<HTMLAnchorElement>('[data-testid=search-card]')?.click();

    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Ses albums');
    expect(element.querySelector('.section-more')?.getAttribute('href')).toBe('/artist/5');
    expect(element.querySelector('.media-text')?.textContent).not.toContain('Queen');
    expect(analytics.resultClick).toHaveBeenCalledWith('album', 0);
  });

  it('should show close artists as pills', () => {
    render({
      cle: 'artistes_proches',
      artistes: [{ id_artiste: '8', artiste: 'Garou', id_artiste_deezer: '20' }],
    });
    const pill = element.querySelector<HTMLAnchorElement>('[data-testid=search-pill]');

    pill?.click();

    expect(pill?.textContent?.trim()).toBe('Garou');
    expect(pill?.getAttribute('href')).toBe('/artist/8');
    expect(element.querySelector('app-search-cards')).toBeNull();
    expect(analytics.resultClick).toHaveBeenCalledWith('artist', 0);
  });

  it('should show the other artists as round photos', () => {
    render({
      cle: 'artistes',
      artistes: [{ id_artiste: '8', artiste: 'Garou', id_artiste_deezer: '20' }],
    });

    element.querySelector<HTMLAnchorElement>('[data-testid=search-card]')?.click();

    expect(element.querySelector('.media-cover--round')).not.toBeNull();
    expect(element.querySelector('.section-more')).toBeNull();
    expect(analytics.resultClick).toHaveBeenCalledWith('artist', 0);
  });

  it('should play its own tracks', () => {
    const morceaux = createMockVideos(3);
    render({ cle: 'versions', morceaux });

    element.querySelectorAll<HTMLButtonElement>('[data-testid=search-track]')[2].click();

    expect(playerService.runPlaylist).toHaveBeenCalledWith(morceaux, 2, '');
    expect(analytics.resultClick).toHaveBeenCalledWith('track', 2);
  });

  it('should show playlists', () => {
    render({ cle: 'playlists_du_moment', playlists: [createPlaylistCard('disco', 'Disco')] });

    expect(element.querySelectorAll('[data-testid=playlist-card]')).toHaveLength(1);
  });
});
