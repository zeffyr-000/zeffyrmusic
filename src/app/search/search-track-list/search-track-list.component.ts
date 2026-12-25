import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  NgbDropdown,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
} from '@ng-bootstrap/ng-bootstrap';
import { FlyToQueueDirective } from '../../directives/fly-to-queue.directive';
import { SearchTrack } from '../../models/search.model';
import { Video } from '../../models/video.model';
import { ToMMSSPipe } from '../../pipes/to-mmss.pipe';
import { PlayerService } from '../../services/player.service';
import { SearchAnalyticsService } from '../../services/search-analytics.service';
import { UserLibraryService } from '../../services/user-library.service';
import { AuthStore, QueueStore } from '../../store';
import { asVideos, showVideoImage, trackImage } from '../search.utils';

/** Every track found, with its links and its actions. */
@Component({
  selector: 'app-search-track-list',
  templateUrl: './search-track-list.component.html',
  styleUrl: './search-track-list.component.scss',
  imports: [
    FlyToQueueDirective,
    NgbDropdown,
    NgbDropdownItem,
    NgbDropdownMenu,
    NgbDropdownToggle,
    RouterLink,
    ToMMSSPipe,
    TranslocoPipe,
  ],
})
export class SearchTrackListComponent {
  private readonly playerService = inject(PlayerService);
  private readonly analytics = inject(SearchAnalyticsService);
  private readonly userLibraryService = inject(UserLibraryService);
  readonly authStore = inject(AuthStore);
  readonly queueStore = inject(QueueStore);

  protected readonly showVideoImage = showVideoImage;

  readonly tracks = input.required<readonly SearchTrack[]>();

  private readonly videos = computed(() => asVideos(this.tracks()));
  readonly rows = computed(() =>
    this.videos().map((video, index) => ({
      video,
      image: trackImage(this.tracks()[index]),
      artistId: Number(video.id_artiste) > 0 ? video.id_artiste : null,
      duration: Number(video.duree) > 0 ? video.duree : '',
    }))
  );

  play(index: number): void {
    this.analytics.resultClick('track', index);
    this.playerService.runPlaylist(this.videos(), index, '');
  }

  isLiked(key: string): boolean {
    return this.userLibraryService.isLiked(key);
  }

  toggleLike(key: string): void {
    const change = this.isLiked(key)
      ? this.userLibraryService.removeLike(key)
      : this.userLibraryService.addLike(key);
    change.subscribe();
  }

  playNext(video: Video): void {
    this.playerService.addVideoAfterCurrentInList(video);
  }

  addToQueue(video: Video): void {
    this.playerService.addInCurrentList([video]);
  }

  addToPlaylist(video: Video): void {
    this.playerService.addVideoInPlaylist(video.key, video.artiste, video.titre, video.duree);
  }
}
