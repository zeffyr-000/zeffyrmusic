import { Component, OnDestroy, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { PlayerService } from '../services/player.service';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { Album, Extra } from '../models/search.model';
import { Subscription } from 'rxjs';
import { ArtistResult } from '../models/artist.model';
import { PlaylistResult } from '../models/playlist.model';
import { Video } from '../models/video.model';
import { SearchService } from '../services/search.service';
import { isPlatformBrowser, SlicePipe } from '@angular/common';
import { DefaultImageDirective } from '../directives/default-image.directive';
import { FlyToQueueDirective } from '../directives/fly-to-queue.directive';
import { SkeletonCardComponent } from '../directives/skeleton-card/skeleton-card.component';
import { SkeletonListComponent } from '../directives/skeleton-list/skeleton-list.component';
import { ToMMSSPipe } from 'src/app/pipes/to-mmss.pipe';
import {
  NgbDropdown,
  NgbDropdownToggle,
  NgbDropdownMenu,
  NgbDropdownItem,
  NgbTooltip,
} from '@ng-bootstrap/ng-bootstrap';
import { UserLibraryService } from '../services/user-library.service';
import { AuthStore, QueueStore } from '../store';

/** Artists and albums shown before « Show all »: one full row of a laptop */
const CARDS_PER_ROW = 6;

@Component({
  selector: 'app-search',
  templateUrl: './search.component.html',
  styleUrl: './search.component.scss',
  imports: [
    RouterLink,
    DefaultImageDirective,
    SkeletonCardComponent,
    SkeletonListComponent,
    SlicePipe,
    TranslocoPipe,
    ToMMSSPipe,
    NgbDropdown,
    NgbDropdownToggle,
    NgbDropdownMenu,
    NgbDropdownItem,
    NgbTooltip,
    FlyToQueueDirective,
  ],
})
export class SearchComponent implements OnInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly searchService = inject(SearchService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly translocoService = inject(TranslocoService);
  private readonly playerService = inject(PlayerService);
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);
  readonly authStore = inject(AuthStore);
  readonly queueStore = inject(QueueStore);
  readonly userLibraryService = inject(UserLibraryService);

  readonly query = signal('');
  readonly isLoading1 = signal(false);
  readonly isLoading2 = signal(false);
  readonly isLoading3 = signal(false);

  readonly listArtists = signal<ArtistResult[] | undefined>(undefined);
  readonly limitArtist = signal(CARDS_PER_ROW);

  readonly listAlbums = signal<Album[] | undefined>(undefined);
  readonly limitAlbum = signal(CARDS_PER_ROW);

  readonly listTracks = signal<Video[] | undefined>(undefined);
  readonly limitTrack = signal(5);

  readonly listExtras = signal<Extra[] | undefined>(undefined);
  readonly limitExtra = signal(5);

  private readonly isBrowser: boolean;
  private paramMapSubscription!: Subscription;

  constructor() {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit() {
    this.paramMapSubscription = this.activatedRoute.paramMap.subscribe(params => {
      this.query.set(params.get('query') ?? '');
      this.isLoading1.set(true);
      this.isLoading2.set(true);
      if (this.authStore.isAuthenticated()) {
        this.isLoading3.set(true);
      }
      this.listArtists.set(undefined);
      this.listAlbums.set(undefined);
      this.listTracks.set(undefined);
      this.listExtras.set(undefined);

      this.searchService.fullSearch1(this.query()).subscribe({
        next: (data: { artist: ArtistResult[]; playlist: PlaylistResult[] }) => {
          this.isLoading1.set(false);
          this.updateSearchMeta();

          this.listArtists.set(data.artist ?? []);
          this.limitArtist.set(CARDS_PER_ROW);

          this.listAlbums.set(data.playlist ?? []);
          this.limitAlbum.set(CARDS_PER_ROW);

          if (this.isBrowser) {
            this.googleAnalyticsService.pageView(
              '/' + this.activatedRoute.snapshot.url.join('/'),
              this.titleService.getTitle()
            );
          }
        },
        // The backend rejects some queries (e.g. Apache 400 on "%"): show the empty
        // state instead of an endless skeleton and an uncaughtException during SSR.
        error: () => {
          this.isLoading1.set(false);
          this.updateSearchMeta();
          this.listArtists.set([]);
          this.listAlbums.set([]);
        },
      });

      this.searchService.fullSearch2(this.query()).subscribe({
        next: (data: { tab_video: Video[] }) => {
          this.isLoading2.set(false);

          this.listTracks.set(data.tab_video ?? []);
          this.limitTrack.set(5);
        },
        error: () => {
          this.isLoading2.set(false);
          this.listTracks.set([]);
        },
      });

      if (this.authStore.isAuthenticated()) {
        this.searchService.fullSearch3(this.query()).subscribe({
          next: (data: { tab_extra: Extra[] }) => {
            this.isLoading3.set(false);

            this.listExtras.set(data.tab_extra || []);
            this.limitExtra.set(5);
          },
          error: () => {
            this.isLoading3.set(false);
            this.listExtras.set([]);
          },
        });
      }
    });
  }

  private updateSearchMeta(): void {
    this.titleService.setTitle(
      this.translocoService.translate('resultats_recherche', { query: this.query() }) +
        ' - Zeffyr Music'
    );
    const description = this.translocoService.translate('description_search', {
      query: this.query(),
    });
    if (description) {
      this.metaService.updateTag({
        name: 'description',
        content: description,
      });
    }
  }

  moreArtists() {
    this.limitArtist.set(this.listArtists()?.length ?? 0);
  }

  moreAlbums() {
    this.limitAlbum.set(this.listAlbums()?.length ?? 0);
  }

  runPlaylistTrack(index: number) {
    const tracks = this.listTracks();
    if (tracks) {
      this.playerService.runPlaylist(tracks, index);
    }
  }

  addVideo(key: string, artist: string, title: string, duration: string | number) {
    this.playerService.addVideoInPlaylist(key, artist, title, duration);
  }

  addVideoAfterCurrentInList(video: Video): void {
    this.playerService.addVideoAfterCurrentInList(video);
  }

  addVideoInEndCurrentList(video: Video): void {
    this.playerService.addInCurrentList([video], null);
  }

  moreTracks() {
    this.limitTrack.set(this.listTracks()?.length ?? 0);
  }

  runPlaylistExtra(index: number) {
    const extras = this.listExtras();
    if (!extras) return;
    const listTransformed = extras.map(e => ({
      ...e,
      titre: e.title,
    })) as unknown as Video[];

    this.playerService.runPlaylist(listTransformed, index);
  }

  moreExtras() {
    this.limitExtra.set(this.listExtras()?.length ?? 0);
  }

  ngOnDestroy() {
    this.paramMapSubscription.unsubscribe();
  }
}
