import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { environment } from 'src/environments/environment';
import { PlaylistThematiqueCard } from '../../models/playlist-thematique.model';
import { Video } from '../../models/video.model';
import { PlaylistCoverComponent } from '../../playlist-cover/playlist-cover.component';
import { COVER_FAMILIES } from '../../playlist-cover/playlist-cover.utils';
import { PlayerService } from '../../services/player.service';
import { PlaylistService } from '../../services/playlist.service';
import { PlayerStore } from '../../store/player/player.store';
import { QueueStore } from '../../store/queue/queue.store';
import { UiStore } from '../../store/ui/ui.store';
import { UserDataStore } from '../../store/user-data/user-data.store';
import { showcaseCard } from '../playlist-showcase.utils';

/** Top of the home page: the featured playlist, played from here, then the other current ones. */
@Component({
  selector: 'app-playlist-highlights',
  templateUrl: './playlist-highlights.component.html',
  styleUrl: './playlist-highlights.component.scss',
  imports: [RouterLink, PlaylistCoverComponent, TranslocoPipe],
})
export class PlaylistHighlightsComponent {
  private readonly translocoService = inject(TranslocoService);
  private readonly playerService = inject(PlayerService);
  private readonly playlistService = inject(PlaylistService);
  private readonly playerStore = inject(PlayerStore);
  private readonly queueStore = inject(QueueStore);
  private readonly userDataStore = inject(UserDataStore);
  private readonly uiStore = inject(UiStore);

  readonly featured = input.required<PlaylistThematiqueCard>();
  readonly current = input<PlaylistThematiqueCard[]>([]);

  private readonly lang = toSignal(this.translocoService.langChanges$, {
    initialValue: this.translocoService.getActiveLang(),
  });

  readonly featuredCard = computed(() => {
    const card = showcaseCard(this.featured(), this.lang());
    return { ...card, tint: COVER_FAMILIES[card.cover.family].tones[0] };
  });
  readonly currentCards = computed(() =>
    this.current().map(playlist => showcaseCard(playlist, this.lang()))
  );

  /** Videos of the featured playlist when the queue was loaded with them at startup, so that playback starts at once */
  private readonly preloaded = computed(() =>
    this.userDataStore.initialThematique() === this.featured().identifiant
      ? this.userDataStore.initialVideos()
      : []
  );
  /** Started from a page of the site, or still the startup queue, then played from the control bar */
  private readonly isInQueue = computed(
    () =>
      this.queueStore.sourceThematique() === this.featured().identifiant ||
      (this.preloaded().length > 0 && this.queueStore.items() === this.preloaded())
  );
  readonly isPlaying = computed(() => this.isInQueue() && this.playerStore.showPauseIcon());

  /** Plays the featured playlist without leaving the page; pauses and resumes it once started */
  togglePlay(): void {
    if (this.isPlaying() || (this.isInQueue() && this.playerStore.isPaused())) {
      this.playerService.onPlayPause();
    } else if (this.preloaded().length > 0) {
      this.run(this.preloaded());
    } else {
      this.playlistService
        .getPlaylist(`${environment.URL_SERVER}json/explore/${this.featured().identifiant}`)
        .subscribe({
          // A 200 with an unexpected body (PHP error, maintenance) has no videos either
          next: playlist =>
            Array.isArray(playlist?.tab_video) && playlist.tab_video.length > 0
              ? this.run(playlist.tab_video)
              : this.showError(),
          error: () => this.showError(),
        });
    }
  }

  private showError(): void {
    this.uiStore.showError(this.translocoService.translate('generic_error'));
  }

  private run(videos: Video[]): void {
    const idPlaylist = videos[0]?.id_playlist ?? null;
    this.playerService.runPlaylist(videos, 0, null, idPlaylist, this.featured().identifiant);
  }
}
