import { NgTemplateOutlet } from '@angular/common';
import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DefaultImageDirective } from '../../directives/default-image.directive';
import { SearchAnswer } from '../../models/search.model';
import { PlaylistCoverComponent } from '../../playlist-cover/playlist-cover.component';
import { showcaseCard } from '../../playlist-showcase/playlist-showcase.utils';
import { PlayerService } from '../../services/player.service';
import { SearchAnalyticsService } from '../../services/search-analytics.service';
import { PlayerStore, QueueStore } from '../../store';
import { SearchTracksComponent } from '../search-tracks/search-tracks.component';
import { answerView, asVideos } from '../search.utils';

/** What the search most likely means, played or opened from here; alone, it comes with a short list. */
@Component({
  selector: 'app-search-answer',
  templateUrl: './search-answer.component.html',
  styleUrl: './search-answer.component.scss',
  imports: [
    DefaultImageDirective,
    NgTemplateOutlet,
    PlaylistCoverComponent,
    RouterLink,
    SearchTracksComponent,
    TranslocoPipe,
  ],
})
export class SearchAnswerComponent {
  private readonly translocoService = inject(TranslocoService);
  private readonly playerService = inject(PlayerService);
  private readonly analytics = inject(SearchAnalyticsService);
  private readonly playerStore = inject(PlayerStore);
  private readonly queueStore = inject(QueueStore);

  readonly answer = input.required<SearchAnswer>();
  /** One of two answers, side by side */
  readonly inDoubt = input(false, { transform: booleanAttribute });
  /** From 1 */
  readonly position = input(1);

  private readonly lang = toSignal(this.translocoService.langChanges$, {
    initialValue: this.translocoService.getActiveLang(),
  });

  readonly view = computed(() => answerView(this.answer(), this.lang(), this.inDoubt()));
  readonly sidePlaylists = computed(() =>
    (this.view().side?.playlists ?? []).map(playlist => showcaseCard(playlist, this.lang()))
  );

  private readonly videos = computed(() => asVideos(this.answer().morceaux));
  private readonly isInQueue = computed(() => {
    const { thematique } = this.view();
    return (
      this.queueStore.items() === this.videos() ||
      (thematique !== null && this.queueStore.sourceThematique() === thematique)
    );
  });
  readonly isPlaying = computed(() => this.isInQueue() && this.playerStore.showPauseIcon());

  /** Plays the answer without leaving the page; pauses and resumes it once started */
  togglePlay(): void {
    if (this.isPlaying() || (this.isInQueue() && this.playerStore.isPaused())) {
      this.playerService.onPlayPause();
      return;
    }
    this.analytics.answerClick(this.view().type, 'play', this.position());
    this.run(0);
  }

  onOpen(): void {
    this.analytics.answerClick(this.view().type, 'open', this.position());
  }

  /** index: position in the side list */
  playSideTrack(index: number): void {
    this.analytics.resultClick('track', index);
    this.run(index + (this.view().side?.offset ?? 0));
  }

  onSidePlaylistOpen(index: number): void {
    this.analytics.resultClick('playlist', index);
  }

  private run(index: number): void {
    const { playlistId, thematique } = this.view();
    this.playerService.runPlaylist(this.videos(), index, playlistId, thematique);
  }
}
