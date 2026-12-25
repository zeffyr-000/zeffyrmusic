import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import type { MockedObject } from 'vitest';
import { SearchAnswer } from '../../models/search.model';
import { PlayerService } from '../../services/player.service';
import { SearchAnalyticsService } from '../../services/search-analytics.service';
import { PlayerStore, QueueStore } from '../../store';
import {
  createAlbumAnswer,
  createArtistAnswer,
  createPlaylistAnswer,
  createTrackAnswer,
} from '../../testing/fixtures';
import { createPlayerServiceMock } from '../../testing/mock-factories';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { SearchAnswerComponent } from './search-answer.component';

describe('SearchAnswerComponent', () => {
  let fixture: ComponentFixture<SearchAnswerComponent>;
  let element: HTMLElement;
  let playerService: MockedObject<PlayerService>;
  let analytics: { answerClick: ReturnType<typeof vi.fn>; resultClick: ReturnType<typeof vi.fn> };

  const render = (answer: SearchAnswer, inputs: Record<string, unknown> = {}): void => {
    TestBed.inject(TranslocoService).setActiveLang('fr');
    fixture = TestBed.createComponent(SearchAnswerComponent);
    fixture.componentRef.setInput('answer', answer);
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    element = fixture.nativeElement;
  };
  const playButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('[data-testid=search-answer-play]')!;
  const links = (selector: string): (string | null)[] =>
    Array.from(element.querySelectorAll(selector), link => link.getAttribute('href'));

  beforeEach(async () => {
    playerService = createPlayerServiceMock();
    analytics = { answerClick: vi.fn(), resultClick: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [SearchAnswerComponent],
      providers: [
        getTranslocoTestingProviders(),
        provideRouter([{ path: '**', children: [] }]),
        { provide: PlayerService, useValue: playerService },
        { provide: SearchAnalyticsService, useValue: analytics },
      ],
    }).compileComponents();
  });

  it('should open the artist from the photo, the name and the link', () => {
    render(createArtistAnswer());

    expect(element.querySelector('.eyebrow')?.textContent).toBe('Artiste');
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Queen');
    expect(links('.featured-link')).toEqual(['/artist/5', '/artist/5', '/artist/5']);
    expect(element.querySelectorAll('[data-testid=search-track]')).toHaveLength(4);
  });

  it('should play the tracks of the artist, without a playlist to go back to', () => {
    const answer = createArtistAnswer();
    render(answer);

    playButton().click();

    expect(playerService.runPlaylist).toHaveBeenCalledWith(answer.morceaux, 0, '', null);
    expect(analytics.answerClick).toHaveBeenCalledWith('artist', 'play', 1);
  });

  it('should pause and resume the answer that plays', () => {
    const answer = createAlbumAnswer();
    TestBed.inject(QueueStore).setQueue(createAlbumAnswer().morceaux as never);
    render(answer);
    expect(fixture.componentInstance.isPlaying()).toBe(false);

    TestBed.inject(QueueStore).setQueue(answer.morceaux as never);
    TestBed.inject(PlayerStore).play();
    fixture.detectChanges();
    playButton().click();

    expect(playButton().textContent).toContain('Pause');
    expect(playerService.onPlayPause).toHaveBeenCalled();
    expect(playerService.runPlaylist).not.toHaveBeenCalled();
    expect(analytics.answerClick).not.toHaveBeenCalled();
  });

  it('should play the clicked track of the side list in the queue of the answer', () => {
    const answer = createTrackAnswer();
    render(answer);

    element.querySelectorAll<HTMLButtonElement>('[data-testid=search-track]')[1].click();

    // The first track of the queue is the answer itself
    expect(playerService.runPlaylist).toHaveBeenCalledWith(answer.morceaux, 2, '', null);
    expect(analytics.resultClick).toHaveBeenCalledWith('track', 1);
  });

  it('should play a thematic playlist as Explore does, with close playlists beside', () => {
    const answer = createPlaylistAnswer();
    render(answer);

    playButton().click();
    element.querySelector<HTMLAnchorElement>('[data-testid=search-side-playlist]')?.click();

    expect(element.querySelector('.featured app-playlist-cover')).not.toBeNull();
    expect(playerService.runPlaylist).toHaveBeenCalledWith(answer.morceaux, 0, '30', 'annees-80');
    expect(links('[data-testid=search-side-playlist]')).toEqual(['/explore/disco']);
    expect(analytics.resultClick).toHaveBeenCalledWith('playlist', 0);
  });

  it('should show one of two answers without its side list, and count its position', () => {
    render(createAlbumAnswer(), { inDoubt: true, position: 2 });

    element.querySelector<HTMLAnchorElement>('[data-testid=search-answer-open]')?.click();

    expect(element.querySelector('[data-testid=search-side]')).toBeNull();
    expect(analytics.answerClick).toHaveBeenCalledWith('album', 'open', 2);
  });

  it('should not link a track without a page', () => {
    render(createTrackAnswer({ id_playlist: null, id_artiste: null }));

    expect(element.querySelector('.featured a')).toBeNull();
    expect(element.querySelector('h2')?.textContent?.trim()).toBe('Thriller');
  });
});
