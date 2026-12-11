import {
  Component,
  DestroyRef,
  PLATFORM_ID,
  inject,
  effect,
  untracked,
  computed,
  signal,
  TemplateRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { environment } from 'src/environments/environment';
import { PlayerService } from '../services/player.service';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { Video, UserVideo } from '../models/video.model';
import { Playlist } from '../models/playlist.model';
import { LocalizedText, PlaylistThematique } from '../models/playlist-thematique.model';
import { PlaylistService } from '../services/playlist.service';
import { APP_BASE_HREF, isPlatformBrowser } from '@angular/common';
import { DefaultImageDirective } from '../directives/default-image.directive';
import { PlaylistCoverComponent } from '../playlist-cover/playlist-cover.component';
import { coverShareUrl, thematiqueCover } from '../playlist-cover/playlist-cover.utils';
import { isRecent } from '../playlist-showcase/playlist-showcase.utils';
import { SkeletonPlaylistComponent } from '../directives/skeleton-playlist/skeleton-playlist.component';
import { ShareButtons } from 'ngx-sharebuttons/buttons';
import { LazyLoadImageDirective } from '../directives/lazy-load-image.directive';
import { FlyToQueueDirective } from '../directives/fly-to-queue.directive';
import { ArtistListComponent } from './artist-list/artist-list.component';
import {
  NgbDropdown,
  NgbDropdownToggle,
  NgbDropdownMenu,
  NgbDropdownItem,
  NgbModal,
  NgbTooltip,
} from '@ng-bootstrap/ng-bootstrap';
import { ToMMSSPipe } from 'src/app/pipes/to-mmss.pipe';
import { SeoService } from '../services/seo.service';
import { UserLibraryService } from '../services/user-library.service';
import { PlaylistThumbnailService } from '../services/playlist-thumbnail.service';
import { PlaylistThumbnailModalComponent } from './playlist-thumbnail-modal/playlist-thumbnail-modal.component';
import { ExportPlaylistModalComponent } from '../directives/export-playlist-modal/export-playlist-modal.component';
import { ReportAlbumModalComponent } from './report-album-modal/report-album-modal.component';
import { UserDataStore } from '../store/user-data/user-data.store';
import { AuthStore, PlayerStore, QueueStore, UiStore } from '../store';
import {
  CdkDragDrop,
  CdkDrag,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-playlist',
  templateUrl: './playlist.component.html',
  styleUrl: './playlist.component.scss',
  imports: [
    DefaultImageDirective,
    PlaylistCoverComponent,
    SkeletonPlaylistComponent,
    RouterLink,
    ShareButtons,
    LazyLoadImageDirective,
    FlyToQueueDirective,
    ArtistListComponent,
    FormField,
    FormRoot,
    NgbDropdown,
    NgbDropdownToggle,
    NgbDropdownMenu,
    NgbDropdownItem,
    NgbTooltip,
    TranslocoPipe,
    ToMMSSPipe,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
  ],
})
export class PlaylistComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly baseHref = inject(APP_BASE_HREF, { optional: true });
  private readonly playlistService = inject(PlaylistService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly playerService = inject(PlayerService);
  private readonly modalService = inject(NgbModal);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly seoService = inject(SeoService);
  private readonly translocoService = inject(TranslocoService);
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);
  private readonly router = inject(Router);
  readonly userDataStore = inject(UserDataStore);
  readonly authStore = inject(AuthStore);
  readonly playerStore = inject(PlayerStore);
  readonly queueStore = inject(QueueStore);
  readonly userLibraryService = inject(UserLibraryService);
  private readonly thumbnailService = inject(PlaylistThumbnailService);
  private readonly uiStore = inject(UiStore);

  readonly isLoading = signal(true);
  readonly isPrivate = signal(false);
  readonly isUnavailable = signal(false);
  readonly idPlaylist = signal<string | null>(null);
  readonly playlist = signal<Video[]>([]);
  private readonly imgBigRaw = signal('');
  readonly imgBig = computed(
    () => this.imgBigRaw() || `${environment.URL_ASSETS}assets/img/default.jpg`
  );
  readonly hasCustomImg = computed(() => !!this.imgBigRaw());
  readonly idTopCharts = signal<string | null>(null);
  readonly idPersoOwner = signal('');
  readonly title = signal('');
  readonly titre = signal('');
  readonly description = signal('');
  readonly artist = signal<string | null>(null);
  readonly idArtist = signal<string | null>(null);
  readonly isLikePage = signal(false);
  /** Catalogue entry when the page is a thematic playlist (/explore/:identifiant) */
  readonly thematique = signal<PlaylistThematique | null>(null);
  readonly schemaType = computed(() => {
    if (this.idTopCharts()) {
      return 'MusicGroup';
    }
    return this.thematique() ? 'MusicPlaylist' : 'MusicAlbum';
  });
  isBrowser: boolean;
  private hasRobotsTag = false;

  readonly videoToRename = signal<Video | null>(null);
  readonly videoToDelete = signal<Video | null>(null);
  readonly renameTrackModel = signal({ titre: '', artiste: '' });
  readonly renameTrackForm = form(
    this.renameTrackModel,
    schemaPath => {
      required(schemaPath.titre);
      validate(schemaPath.titre, ({ value }) => {
        if ((value() as string).length > 80) {
          return {
            kind: 'maxlength',
            message: this.translocoService.translate('validation_maxlength', { max: 80 }),
          };
        }
        return null;
      });
    },
    {
      submission: {
        action: async () => {
          const video = this.videoToRename();
          if (!video) {
            return;
          }
          try {
            const result = await firstValueFrom(
              this.userLibraryService.renameTrack(
                video.id_video,
                this.renameTrackModel().titre,
                this.renameTrackModel().artiste
              )
            );
            if (result.success) {
              this.playlist.set(
                this.playlist().map(v =>
                  v.id_video === video.id_video
                    ? {
                        ...v,
                        titre: result.titre,
                        artiste: result.artiste,
                        artists: result.artists,
                      }
                    : v
                )
              );
              this.modalService.dismissAll();
              this.uiStore.showSuccess(this.translocoService.translate('track_renamed'));
            } else {
              this.uiStore.showError(this.translocoService.translate('generic_error'));
            }
          } catch {
            this.uiStore.showError(this.translocoService.translate('generic_error'));
          }
        },
      },
    }
  );

  readonly isFollower = computed(() => {
    const id = this.idPlaylist();
    if (!id) {
      return false;
    }
    return this.userDataStore.isFollowing(id);
  });

  readonly currentIdPlaylistPlaying = computed(() => {
    return this.queueStore.sourcePlaylistId() || '';
  });

  readonly isOwner = computed(
    () => this.authStore.isAuthenticated() && this.idPersoOwner() === this.authStore.idPerso()
  );

  /** Drawn cover of a thematic playlist, in place of the header image */
  readonly thematiqueCover = computed(() => {
    const thematique = this.thematique();
    return thematique ? thematiqueCover(thematique, this.translocoService.getActiveLang()) : null;
  });

  /** Artists of the "With X, Y, Z and more" line; empty for the artist of the month, alone on the playlist */
  readonly thematiqueArtistes = computed(() => {
    const thematique = this.thematique();
    return thematique && !thematique.artiste ? thematique.artistes.join(', ') : '';
  });

  /** Only a recent update is worth telling: an older date would make the playlist look stale */
  readonly isRecentlyUpdated = computed(() => isRecent(this.thematique()?.date_maj ?? 0));

  readonly canRenameTrack = computed(() => this.isOwner() || this.authStore.isAdmin());

  readonly isReorderable = computed(() => this.isLikePage() || this.isOwner());

  /** True when the playlist is an album (has artist, not a top chart, not likes, not a user playlist) */
  readonly isAlbum = computed(() => {
    const ownerId = this.idPersoOwner();
    const isUserPlaylist = !!ownerId && ownerId !== '0';
    return !this.isLikePage() && !this.idTopCharts() && !!this.artist() && !isUserPlaylist;
  });

  /** Reporting is offered on catalogue albums to signed-in users only */
  readonly canReportAlbum = computed(() => this.isAlbum() && this.authStore.isAuthenticated());

  /** True when at least one entry of the actions dropdown is visible */
  readonly hasActionsMenu = computed(
    () =>
      this.isOwner() ||
      this.isLikePage() ||
      (this.authStore.isAdmin() && this.isAlbum()) ||
      this.canReportAlbum()
  );

  private lastAdjustedKey: string | null = null;
  private lastAdjustedDuration = 0;
  private pendingKeyChange = false;

  constructor() {
    this.isBrowser = isPlatformBrowser(this.platformId);

    inject(DestroyRef).onDestroy(() => this.clearNoIndex());

    this.activatedRoute.params.pipe(takeUntilDestroyed()).subscribe(() => {
      this.isLoading.set(true);
      this.initLoad();
    });

    // Effect to reload playlist when a video is added to it from another component
    effect(() => {
      const added = this.uiStore.videoAddedToPlaylistId();
      if (added?.id === untracked(this.idPlaylist)) {
        this.loadPlaylist('');
      }
    });

    // Effect to adjust playlist duration when track changes
    effect(() => {
      const currentKey = this.queueStore.currentKey();
      const duration = this.playerStore.duration();

      if (!currentKey || duration <= 0) {
        return;
      }

      if (currentKey !== this.lastAdjustedKey) {
        this.lastAdjustedKey = currentKey;
        this.lastAdjustedDuration = duration;
        this.pendingKeyChange = true;
        return;
      }

      if (this.pendingKeyChange) {
        if (Math.abs(duration - this.lastAdjustedDuration) > 1) {
          this.pendingKeyChange = false;
          this.lastAdjustedDuration = duration;
          this.adjustPlaylistDuration(duration);
        }
        return;
      }

      if (Math.abs(duration - this.lastAdjustedDuration) > 1) {
        this.lastAdjustedDuration = duration;
        this.adjustPlaylistDuration(duration);
      }
    });

    // Effect to sync liked videos to playlist on like page
    effect(() => {
      const likedVideos = this.userDataStore.likedVideos();
      if (!this.isLikePage() || !likedVideos || likedVideos.length === 0) {
        return;
      }

      this.playlist.set(likedVideos.map(element => ({ ...element }) as unknown as Video));
    });
  }

  openShareModal(content: TemplateRef<unknown>): void {
    this.modalService.open(content, {
      centered: true,
      size: 'md',
    });
  }

  openExportModal(): void {
    const modalRef = this.modalService.open(ExportPlaylistModalComponent, { size: 'lg' });
    modalRef.componentInstance.tracks.set(this.playlist() ?? []);
    const exportTitle = this.isLikePage()
      ? this.translocoService.translate('mes_likes')
      : this.titre() || this.title();
    modalRef.componentInstance.playlistTitle.set(exportTitle);
  }

  openReportModal(): void {
    const idPlaylist = this.idPlaylist();
    if (!idPlaylist) {
      return;
    }
    const modalRef = this.modalService.open(ReportAlbumModalComponent, {
      centered: true,
      size: 'md',
    });
    modalRef.componentInstance.idPlaylist = idPlaylist;
  }

  openRenameModal(video: Video, tpl: TemplateRef<unknown>): void {
    this.videoToRename.set(video);
    this.renameTrackModel.set({ titre: video.titre, artiste: video.artiste });
    this.modalService.open(tpl, { centered: true, size: 'md' });
  }

  openDeleteModal(video: Video, tpl: TemplateRef<unknown>): void {
    this.videoToDelete.set(video);
    this.modalService.open(tpl, { centered: true, size: 'md' });
  }

  initLoad() {
    this.clearNoIndex();
    if (this.activatedRoute.snapshot.url[0].path === 'like') {
      // Skip loading likes on server — requires auth context
      if (!this.isBrowser) {
        return;
      }
      this.loadLike();
    } else {
      const idPlaylist = this.activatedRoute.snapshot.paramMap.get('id_playlist');
      const id = this.activatedRoute.snapshot.paramMap.get('id');
      const identifiant = this.activatedRoute.snapshot.paramMap.get('identifiant');

      let url: string;
      if (idPlaylist !== null) {
        url = environment.URL_SERVER + 'json/playlist/' + idPlaylist;
      } else if (this.activatedRoute.snapshot.url[0].path === 'top') {
        url = environment.URL_SERVER + 'json/top/' + id;
      } else if (identifiant !== null) {
        url = environment.URL_SERVER + 'json/explore/' + identifiant;
      } else {
        url = '';
      }

      this.loadPlaylist(url);
    }
  }

  getMetaDescription(data: Playlist) {
    let description: string;

    if (data.playlist_thematique) {
      description = this.localized(data.playlist_thematique.accroche);
    } else if (data.id_top !== undefined) {
      description = this.translocoService.translate('description_top', {
        title: data.title,
        count: data.tab_video?.length || 0,
        description: data.description,
      });
    } else if (data.artiste !== undefined && data.titre !== undefined) {
      description = this.translocoService.translate(
        data.artiste ? 'description_album_artist' : 'description_album',
        {
          title: data.titre,
          artist: data.artiste,
          year: data.year,
          count: data.tab_video?.length || 0,
        }
      );
    } else {
      description = this.translocoService.translate('description_playlist', {
        title: data.title,
        count: data.tab_video?.length || 0,
      });
    }
    return description;
  }

  getMetaTitle(data: Playlist) {
    let title: string;

    if (data.playlist_thematique) {
      const { titre, date_maj } = data.playlist_thematique;
      title =
        date_maj > 0
          ? this.translocoService.translate('title_playlist_thematique', {
              title: this.localized(titre),
              month: this.formatDate(date_maj, { month: 'long', year: 'numeric' }),
            })
          : this.localized(titre) + ' - Zeffyr Music';
    } else if (data.id_top !== undefined) {
      if (data.decade) {
        title = this.translocoService.translate('title_top_decade', { title: data.title });
      } else {
        title = this.translocoService.translate('title_top_element', { title: data.title });
      }
    } else if (data.artiste !== undefined && data.titre !== undefined) {
      title = this.translocoService.translate(data.artiste ? 'title_album_artist' : 'title_album', {
        title: data.titre,
        artist: data.artiste,
        year: data.year,
        count: data.tab_video?.length || 0,
      });
    } else {
      title = data.title;
    }
    return title;
  }

  loadPlaylist(url: string) {
    this.resetAdjustmentState();

    this.playlistService.getPlaylist(url, this.idPlaylist() ?? undefined).subscribe({
      next: (data: Playlist) => {
        this.isLoading.set(false);

        if (data.introuvable) {
          this.showUnavailable();
          this.setNoIndex();
        } else if (data.est_prive === undefined) {
          this.updatePlaylistState(data);
          this.updateSeoMetadata(data);
        } else {
          // On server, don't show private message — defer to client
          if (!this.isBrowser) {
            return;
          }
          this.isPrivate.set(true);
        }

        this.trackPageView();
      },
      // Already reported and surfaced by errorInterceptor; handling it here keeps an
      // API failure from becoming an uncaughtException during SSR.
      error: () => {
        // A failed route load must not keep showing the previous playlist; a failed
        // in-place refresh (url === '') keeps the already rendered one.
        if (url !== '') {
          this.showUnavailable();
        } else {
          this.isLoading.set(false);
        }
      },
    });
  }

  /** Shows the "not available" state and drops the previous playlist's SEO metadata */
  private showUnavailable(): void {
    this.resetToDefaultState();
    this.isUnavailable.set(true);
    this.titleService.setTitle(
      this.translocoService.translate('playlist_not_available') + ' - Zeffyr Music'
    );
    this.clearOgMetaTags();
    // The data-less canonical branch is browser-only (never taken on the server).
    if (this.isBrowser) {
      this.updateCanonicalUrl();
    }
  }

  loadLike() {
    this.resetAdjustmentState();
    this.resetToDefaultState();
    this.isLikePage.set(true);

    const likedVideos = this.userDataStore.likedVideos();
    if (likedVideos && likedVideos.length > 0) {
      this.playlist.set(likedVideos.map(element => ({ ...element }) as unknown as Video));
    }

    this.titleService.setTitle(this.translocoService.translate('mes_likes') + ' - Zeffyr Music');
    this.clearOgMetaTags();
    this.updateCanonicalUrl();
    this.trackPageView();
  }

  /** Resets duration adjustment tracking state */
  private resetAdjustmentState(): void {
    this.lastAdjustedKey = null;
    this.lastAdjustedDuration = 0;
  }

  /** Resets playlist signals to default values */
  private resetToDefaultState(): void {
    this.isLoading.set(false);
    this.isPrivate.set(false);
    this.isUnavailable.set(false);
    this.idPlaylist.set('');
    this.playlist.set([]);
    this.imgBigRaw.set('');
    this.idTopCharts.set(null);
    this.title.set('');
    this.titre.set('');
    this.description.set('');
    this.artist.set(null);
    this.idArtist.set(null);
    this.idPersoOwner.set('');
    this.thematique.set(null);
  }

  /** Updates component state from playlist data */
  private updatePlaylistState(data: Playlist): void {
    this.isPrivate.set(false);
    this.isUnavailable.set(false);
    this.idPlaylist.set(data.id_playlist);
    this.playlist.set(data.tab_video);
    this.imgBigRaw.set(data.img_big || '');
    this.idTopCharts.set(data.id_top || null);
    const thematique = data.playlist_thematique ?? null;
    this.thematique.set(thematique);
    this.title.set(thematique ? this.localized(thematique.titre) : data.title);
    this.titre.set(data.titre || '');
    this.description.set(thematique ? this.localized(thematique.accroche) : data.description || '');
    this.artist.set(data.artiste || '');
    this.idArtist.set(data.id_artiste ?? null);
    this.idPersoOwner.set(data.id_perso);

    if (data.est_suivi && !this.userDataStore.isFollowing(data.id_playlist)) {
      this.userDataStore.addFollow({
        id_playlist: data.id_playlist,
        titre: data.titre || data.title,
        artiste: data.artiste,
        url_image: data.img_big,
        thematique: data.playlist_thematique ?? null,
      });
    }
  }

  /** Updates SEO metadata for the playlist */
  private updateSeoMetadata(data: Playlist): void {
    this.titleService.setTitle(this.getMetaTitle(data));
    this.metaService.updateTag({ property: 'og:title', content: this.getMetaTitle(data) });
    this.metaService.updateTag({ name: 'description', content: this.getMetaDescription(data) });

    const ogDescription = this.getOgDescription(data);
    this.metaService.updateTag({ property: 'og:description', content: ogDescription });

    if (data.playlist_thematique) {
      // Exported share image of the drawn cover: link previews need a real 1200 x 630 file
      this.metaService.updateTag({
        property: 'og:image',
        content: coverShareUrl(data.playlist_thematique.identifiant),
      });
      this.metaService.updateTag({ property: 'og:image:width', content: '1200' });
      this.metaService.updateTag({ property: 'og:image:height', content: '630' });
      this.metaService.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    } else {
      this.removeLargeImageTags();
      if (data.og_image || data.img_big) {
        this.metaService.updateTag({
          property: 'og:image',
          content: data.og_image || data.img_big,
        });
      }
    }

    this.updateCanonicalUrl(data);
  }

  /** Generates OpenGraph description based on playlist type */
  private getOgDescription(data: Playlist): string {
    if (data.playlist_thematique) {
      return this.localized(data.playlist_thematique.accroche);
    }
    if (data.artiste !== undefined && data.titre !== undefined) {
      return (
        this.translocoService.translate('description_partage', {
          artiste: data.artiste,
          album: data.titre,
        }) || ''
      );
    }
    return (
      this.translocoService.translate('description_partage_playlist', {
        playlist: this.title() || data.title,
      }) || ''
    );
  }

  /** Clears OpenGraph meta tags */
  private clearOgMetaTags(): void {
    this.metaService.updateTag({ property: 'og:title', content: '' });
    this.metaService.updateTag({ property: 'og:description', content: '' });
    this.metaService.updateTag({ property: 'og:image', content: '' });
    this.removeLargeImageTags();
  }

  /** Removes the share image size and card tags, set for thematic playlists only */
  private removeLargeImageTags(): void {
    this.metaService.removeTag("property='og:image:width'");
    this.metaService.removeTag("property='og:image:height'");
    this.metaService.removeTag("name='twitter:card'");
  }

  /** Updates canonical URL for SEO */
  private updateCanonicalUrl(data?: Playlist): void {
    if (this.isBrowser) {
      this.metaService.updateTag({ property: 'og:url', content: document.location.href });
      this.seoService.updateCanonicalUrl(document.location.href);
    } else if (data) {
      const url = environment.URL_BASE + this.canonicalPath(data);
      this.metaService.updateTag({ property: 'og:url', content: url });
      this.seoService.updateCanonicalUrl(url);
    } else {
      const url = `https://www.${this.baseHref}/${this.router.url}`;
      this.metaService.updateTag({ property: 'og:url', content: url });
      this.seoService.updateCanonicalUrl(url);
    }
  }

  /** Path of the canonical URL for a loaded playlist */
  private canonicalPath(data: Playlist): string {
    if (data.playlist_thematique) {
      return `explore/${data.playlist_thematique.identifiant}`;
    }
    return data.id_top ? `top/${data.id_top}` : `playlist/${this.idPlaylist()}`;
  }

  /** A thematic playlist that is not available answers 200: keep it out of search engines */
  private setNoIndex(): void {
    this.metaService.updateTag({ name: 'robots', content: 'noindex' });
    this.hasRobotsTag = true;
  }

  private clearNoIndex(): void {
    if (this.hasRobotsTag) {
      this.metaService.removeTag('name="robots"');
      this.hasRobotsTag = false;
    }
  }

  /** Text in the active language */
  private localized(value: LocalizedText): string {
    return this.translocoService.getActiveLang() === 'en' ? value.en : value.fr;
  }

  private formatDate(timestamp: number, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(this.translocoService.getActiveLang(), options).format(
      new Date(timestamp * 1000)
    );
  }

  /** Tracks page view in Google Analytics */
  private trackPageView(): void {
    if (this.isBrowser) {
      this.googleAnalyticsService.pageView(
        '/' + this.activatedRoute.snapshot.url.join('/'),
        this.titleService.getTitle()
      );
    }
  }

  switchFollow() {
    const id = this.idPlaylist();
    if (id) {
      this.userLibraryService
        .toggleFollow(
          id,
          this.titre() || this.title(),
          this.artist() ?? '',
          this.imgBig(),
          this.thematique()
        )
        .subscribe();
    }
  }

  runPlaylist(index = 0) {
    this.playerService.runPlaylist(
      this.playlist(),
      index,
      this.idTopCharts(),
      this.idPlaylist(),
      this.thematique()?.identifiant ?? null
    );
  }

  pausePlaylist() {
    this.playerService.onPlayPause();
  }

  addInCurrentList() {
    this.playerService.addInCurrentList(
      this.playlist(),
      this.idTopCharts(),
      this.thematique()?.identifiant ?? null
    );
  }

  addVideo(key: string, artist: string, title: string, duration: string | number) {
    this.playerService.addVideoInPlaylist(key, artist, title, duration);
  }

  removeVideo(idVideo: string) {
    this.userLibraryService.removeVideoFromPlaylist(idVideo).subscribe(success => {
      if (success) {
        this.playerService.removeVideoFromQueue(idVideo);
        this.loadPlaylist('');
      }
    });
  }

  addVideoAfterCurrentInList(video: Video) {
    this.playerService.addVideoAfterCurrentInList(video);
  }

  addVideoInEndCurrentList(video: Video) {
    this.playerService.addInCurrentList(
      [video],
      this.idTopCharts(),
      this.thematique()?.identifiant ?? null
    );
  }

  /** Handles track reorder via drag-and-drop */
  onTrackDrop(event: CdkDragDrop<Video[]>): void {
    if (event.previousIndex === event.currentIndex) {
      return;
    }

    const previousPlaylist = this.playlist();
    const reordered = [...previousPlaylist];
    moveItemInArray(reordered, event.previousIndex, event.currentIndex);

    if (this.isLikePage()) {
      const reorderedLikes: UserVideo[] = reordered.map(v => ({
        id: (v as unknown as UserVideo).id ?? v.id_video,
        key: v.key,
        titre: v.titre,
        duree: v.duree,
        artiste: v.artiste,
        artists: v.artists,
      }));
      this.userDataStore.reorderLikedVideos(reorderedLikes);

      this.userLibraryService.reorderLikes(reorderedLikes.map(v => v.key)).subscribe(success => {
        if (!success) {
          this.userDataStore.reorderLikedVideos(
            previousPlaylist.map(v => ({
              id: (v as unknown as UserVideo).id ?? v.id_video,
              key: v.key,
              titre: v.titre,
              duree: v.duree,
              artiste: v.artiste,
              artists: v.artists,
            }))
          );
          this.uiStore.showError(this.translocoService.translate('reorder_error'));
        }
      });
    } else {
      const idPlaylist = this.idPlaylist();
      if (!idPlaylist) {
        return;
      }
      this.playlist.set(reordered);
      this.userLibraryService
        .reorderPlaylistTracks(
          idPlaylist,
          reordered.map(v => v.id_video)
        )
        .subscribe(success => {
          if (!success) {
            this.playlist.set(previousPlaylist);
            this.uiStore.showError(this.translocoService.translate('reorder_error'));
          }
        });
    }
  }

  sumDurationPlaylist() {
    const currentPlaylist = this.playlist();
    if (currentPlaylist === undefined) {
      return '';
    }

    let charDuration = '';
    let sumDuration = 0;

    for (const element of currentPlaylist) {
      if (Number.parseInt(element.duree, 10) > 0) {
        sumDuration += Number.parseInt(element.duree, 10);
      }
    }

    const hour = Math.floor(sumDuration / 3600);
    if (hour > 0) {
      charDuration += hour + ' h ';
      sumDuration -= 3600 * hour;
    }

    const minut = Math.floor(sumDuration / 60);
    if (minut > 0) {
      charDuration += minut + ' min';
    }

    return charDuration;
  }

  openThumbnailModal(): void {
    const idPlaylist = this.idPlaylist();
    if (!idPlaylist) {
      return;
    }
    const modalRef = this.modalService.open(PlaylistThumbnailModalComponent, {
      centered: true,
      size: 'lg',
    });
    modalRef.componentInstance.idPlaylist = idPlaylist;
    modalRef.result.then(
      result => this.imgBigRaw.set(result.img_big),
      () => undefined
    );
  }

  resetThumbnail(): void {
    const idPlaylist = this.idPlaylist();
    if (!idPlaylist) {
      return;
    }
    this.thumbnailService.resetThumbnail(idPlaylist).subscribe({
      next: result => this.imgBigRaw.set(result.img_big),
      error: () =>
        this.uiStore.showError(this.translocoService.translate('playlist_thumbnail_error')),
    });
  }

  adjustPlaylistDuration(totalTime: number) {
    const currentKey = untracked(() => this.queueStore.currentKey());
    const currentPlaylist = untracked(this.playlist);
    const target = currentPlaylist.find(video => video.key === currentKey);
    // Skip write if current track isn't in this playlist or duration already matches.
    // Prevents NG0101 (infinite change detection) from cascading signal writes.
    if (!target) {
      return;
    }
    const newDuree = totalTime.toString();
    if (target.duree === newDuree) {
      return;
    }
    const updatedPlaylist = currentPlaylist.map(video =>
      video.key === currentKey ? { ...video, duree: newDuree } : video
    );
    this.playlist.set(updatedPlaylist);
  }
}
