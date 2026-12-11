import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import type { MockedObject } from 'vitest';
import { TranslocoService } from '@jsverse/transloco';
import { PlaylistThematiqueCard } from '../../models/playlist-thematique.model';
import { Video } from '../../models/video.model';
import { PlayerService } from '../../services/player.service';
import { PlaylistService } from '../../services/playlist.service';
import { PlayerStore } from '../../store/player/player.store';
import { QueueStore } from '../../store/queue/queue.store';
import { UiStore } from '../../store/ui/ui.store';
import { UserDataStore } from '../../store/user-data/user-data.store';
import { createPlayerServiceMock } from '../../testing/mock-factories';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { PlaylistHighlightsComponent } from './playlist-highlights.component';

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

const FEATURED = card('noel-en-chansons', 'Noël en chansons', 'Christmas in Song');
const VIDEOS = [{ key: 'k1', id_playlist: '80639' }, { key: 'k2' }] as Video[];
const CURRENT: PlaylistThematiqueCard[] = [
  card('cocooning', 'Cocooning'),
  card('tout-frais', 'Tout frais'),
];

describe('PlaylistHighlightsComponent', () => {
  let fixture: ComponentFixture<PlaylistHighlightsComponent>;
  let element: HTMLElement;
  let playerService: MockedObject<PlayerService>;
  let playlistService: { getPlaylist: ReturnType<typeof vi.fn> };

  const text = (selector: string): string =>
    (element.querySelector(selector)?.textContent ?? '').replaceAll(/\s+/g, ' ').trim();

  function render(featured = FEATURED, current = CURRENT, lang = 'fr'): void {
    TestBed.inject(TranslocoService).setActiveLang(lang);
    fixture = TestBed.createComponent(PlaylistHighlightsComponent);
    fixture.componentRef.setInput('featured', featured);
    fixture.componentRef.setInput('current', current);
    fixture.detectChanges();
    element = fixture.nativeElement;
  }

  beforeEach(async () => {
    playerService = createPlayerServiceMock();
    playlistService = { getPlaylist: vi.fn().mockReturnValue(of({ tab_video: VIDEOS })) };
    await TestBed.configureTestingModule({
      imports: [PlaylistHighlightsComponent],
      providers: [
        getTranslocoTestingProviders(),
        provideRouter([]),
        { provide: PlayerService, useValue: playerService },
        { provide: PlaylistService, useValue: playlistService },
      ],
    }).compileComponents();
  });

  /** Same state as after the ping: the featured playlist waits in the queue */
  function preload(thematique = FEATURED.identifiant): void {
    TestBed.inject(UserDataStore).initialize({
      playlists: [],
      follows: [],
      likedVideos: [],
      initialVideos: VIDEOS,
      initialThematique: thematique,
    });
    TestBed.inject(QueueStore).setQueue(VIDEOS);
  }
  const playButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('[data-testid=featured-play]')!;

  it('should feature the playlist of the period, without a title on the cover', () => {
    render();
    expect(text('.featured .eyebrow')).toBe('À la une');
    expect(text('.featured h2')).toBe('Noël en chansons');
    const links = Array.from(element.querySelectorAll('.featured a'), a => a.getAttribute('href'));
    // Cover, title and « See the playlist »
    expect(links).toEqual(new Array(3).fill('/explore/noel-en-chansons'));
    expect(element.querySelector('.featured app-playlist-cover')?.classList).toContain(
      'cover-untitled'
    );
  });

  it('should play the preloaded playlist at once, without any request', () => {
    preload();
    render();
    expect(text('.cta')).toContain('Écouter');

    playButton().click();
    expect(playerService.runPlaylist).toHaveBeenCalledWith(
      VIDEOS,
      0,
      null,
      '80639',
      'noel-en-chansons'
    );
    expect(playlistService.getPlaylist).not.toHaveBeenCalled();
  });

  it('should load the playlist first when the queue started with another one', () => {
    preload('');
    render();

    playButton().click();
    expect(playlistService.getPlaylist).toHaveBeenCalledWith(
      expect.stringContaining('json/explore/noel-en-chansons')
    );
    expect(playerService.runPlaylist).toHaveBeenCalledTimes(1);
  });

  it('should tell when the playlist cannot be loaded', () => {
    const showError = vi.spyOn(TestBed.inject(UiStore), 'showError');
    playlistService.getPlaylist
      .mockReturnValueOnce(throwError(() => new Error('network')))
      .mockReturnValueOnce(of({ introuvable: true }));
    preload('');
    render();

    playButton().click();
    playButton().click();
    expect(showError).toHaveBeenCalledTimes(2);
    expect(playerService.runPlaylist).not.toHaveBeenCalled();
  });

  it('should pause then resume the playlist, even when started from the control bar', () => {
    preload();
    render();
    const playerStore = TestBed.inject(PlayerStore);

    playerStore.play();
    fixture.detectChanges();
    expect(text('.cta')).toContain('Pause');
    playButton().click();

    playerStore.pause();
    fixture.detectChanges();
    expect(text('.cta')).toContain('Écouter');
    playButton().click();

    expect(playerService.onPlayPause).toHaveBeenCalledTimes(2);
    expect(playerService.runPlaylist).not.toHaveBeenCalled();
  });

  it('should not offer to pause another playlist', () => {
    preload();
    TestBed.inject(QueueStore).setQueue([{ key: 'k9' }] as Video[], '1', null, 'disco');
    TestBed.inject(PlayerStore).play();
    render();
    expect(text('.cta')).toContain('Écouter');

    playButton().click();
    expect(playerService.runPlaylist).toHaveBeenCalledTimes(1);
  });

  it('should link the current playlists', () => {
    render();
    const items = Array.from(element.querySelectorAll('[data-testid=current-playlist]'));
    expect(items.map(item => item.getAttribute('href'))).toEqual([
      '/explore/cocooning',
      '/explore/tout-frais',
    ]);
    expect(text('.current-title')).toBe('Cocooning');
  });

  it('should do without current playlists', () => {
    render(FEATURED, []);
    expect(element.querySelector('.current')).toBeNull();
  });

  it('should show the titles in English', () => {
    render(FEATURED, CURRENT, 'en');
    expect(text('.featured h2')).toBe('Christmas in Song');
    expect(text('.featured .eyebrow')).toBe('Featured');
  });
});
