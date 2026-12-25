import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import type { MockedObject } from 'vitest';
import { SearchTrack } from '../../models/search.model';
import { PlayerService } from '../../services/player.service';
import { SearchAnalyticsService } from '../../services/search-analytics.service';
import { UserLibraryService } from '../../services/user-library.service';
import { AuthStore, QueueStore } from '../../store';
import { createMockVideo, createMockVideos } from '../../testing/fixtures';
import { createPlayerServiceMock } from '../../testing/mock-factories';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { SearchTrackListComponent } from './search-track-list.component';

describe('SearchTrackListComponent', () => {
  let fixture: ComponentFixture<SearchTrackListComponent>;
  let element: HTMLElement;
  let playerService: MockedObject<PlayerService>;
  const analytics = { resultClick: vi.fn() };
  const library = { isLiked: vi.fn(), addLike: vi.fn(), removeLike: vi.fn() };

  const render = (tracks: readonly SearchTrack[]): void => {
    fixture = TestBed.createComponent(SearchTrackListComponent);
    fixture.componentRef.setInput('tracks', tracks);
    fixture.detectChanges();
    element = fixture.nativeElement;
  };
  const login = (): void =>
    TestBed.inject(AuthStore).login(
      { pseudo: 'test', mail: 'test@test.com', idPerso: '123', isAdmin: false },
      { darkModeEnabled: false, language: 'fr' }
    );
  const links = (): (string | null)[] =>
    Array.from(element.querySelectorAll('a'), link => link.getAttribute('href'));
  const menuItems = (): HTMLButtonElement[] =>
    Array.from(element.querySelectorAll('.dropdown-item button'));

  beforeEach(async () => {
    vi.resetAllMocks();
    playerService = createPlayerServiceMock();
    library.addLike.mockReturnValue(of(true));
    library.removeLike.mockReturnValue(of(true));
    await TestBed.configureTestingModule({
      imports: [SearchTrackListComponent],
      providers: [
        getTranslocoTestingProviders(),
        provideRouter([{ path: '**', children: [] }]),
        { provide: PlayerService, useValue: playerService },
        { provide: SearchAnalyticsService, useValue: analytics },
        { provide: UserLibraryService, useValue: library },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(AuthStore).logout();
    TestBed.inject(QueueStore).clear();
  });

  it('should play the whole list from the clicked track', () => {
    const tracks = createMockVideos(3);
    render(tracks);

    element.querySelectorAll<HTMLButtonElement>('.found-title')[1].click();

    expect(playerService.runPlaylist).toHaveBeenCalledWith(tracks, 1, '');
    expect(analytics.resultClick).toHaveBeenCalledWith('track', 1);
  });

  it('should link the artist and the album that have a page', () => {
    render([
      createMockVideo({ id_artiste: 5, id_playlist: '10' }),
      createMockVideo({ titre_album: '', duree: '0' }),
    ]);

    expect(links()).toEqual(['/artist/5', '/playlist/10']);
    expect(
      Array.from(element.querySelectorAll('.found-duration'), item => item.textContent?.trim())
    ).toEqual(['03:00', '']);
  });

  it('should mark the track that plays', () => {
    const tracks = createMockVideos(2);
    TestBed.inject(QueueStore).setQueue(tracks);
    render(tracks);

    const rows = element.querySelectorAll('[data-testid=search-list-track]');

    expect(Array.from(rows, row => row.classList.contains('active'))).toEqual([true, false]);
  });

  it('should add a track to the queue', () => {
    const [video] = createMockVideos(1);
    render([video]);

    menuItems().forEach(item => item.click());

    expect(menuItems()).toHaveLength(2);
    expect(element.querySelector('.btn-like')).toBeNull();
    expect(playerService.addVideoAfterCurrentInList).toHaveBeenCalledWith(video);
    expect(playerService.addInCurrentList).toHaveBeenCalledWith([video]);
  });

  it('should add a track to a playlist of the user', () => {
    login();
    render(createMockVideos(1));

    menuItems()[2].click();

    expect(playerService.addVideoInPlaylist).toHaveBeenCalledWith('k1', 'A1', 'Song 1', '180');
  });

  it.each([
    [false, 'addLike' as const],
    [true, 'removeLike' as const],
  ])('should, for a track whose like is %s, call %s', (isLiked, method) => {
    library.isLiked.mockReturnValue(isLiked);
    login();
    render(createMockVideos(1));

    element.querySelector<HTMLButtonElement>('.btn-like')?.click();

    expect(library[method]).toHaveBeenCalledWith('k1');
  });
});
