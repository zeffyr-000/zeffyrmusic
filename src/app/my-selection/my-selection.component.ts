import { Component, OnInit, PLATFORM_ID, TemplateRef, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { UserLibraryService } from '../services/user-library.service';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { Title } from '@angular/platform-browser';
import { TranslocoService, TranslocoPipe } from '@jsverse/transloco';
import { RouterLink } from '@angular/router';
import { DefaultImageDirective } from '../directives/default-image.directive';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { UserDataStore } from '../store/user-data/user-data.store';
import { UiStore } from '../store/ui/ui.store';
import { PlaylistThematiqueCard } from '../models/playlist-thematique.model';
import { FollowItem } from '../models/follow.model';
import { PlaylistCoverComponent } from '../playlist-cover/playlist-cover.component';
import { PlaylistCoverData } from '../playlist-cover/playlist-cover.model';
import { thematiqueCover } from '../playlist-cover/playlist-cover.utils';

@Component({
  selector: 'app-my-selection',
  templateUrl: './my-selection.component.html',
  styleUrl: './my-selection.component.scss',
  imports: [RouterLink, DefaultImageDirective, PlaylistCoverComponent, TranslocoPipe],
})
export class MySelectionComponent implements OnInit {
  private readonly userLibraryService = inject(UserLibraryService);
  private readonly titleService = inject(Title);
  private readonly translocoService = inject(TranslocoService);
  private readonly modalService = inject(NgbModal);
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);
  private readonly platformId = inject(PLATFORM_ID);
  readonly userDataStore = inject(UserDataStore);
  private readonly uiStore = inject(UiStore);

  private readonly pendingDeleteId = signal('');
  readonly pendingDeleteTitle = signal('');
  readonly pendingDeleteArtist = signal('');

  ngOnInit() {
    this.titleService.setTitle(this.translocoService.translate('ma_selection') + ' - Zeffyr Music');

    if (isPlatformBrowser(this.platformId)) {
      this.googleAnalyticsService.pageView('/my-selection', this.titleService.getTitle());
    }
  }

  /** A playlist of Explore has no image: its cover is drawn */
  thematicCover(playlist: PlaylistThematiqueCard): PlaylistCoverData {
    return thematiqueCover(playlist, this.translocoService.getActiveLang());
  }

  /** Name of a playlist of Explore as the API serves it, in the active language (« Remonter le temps : 2003 ») */
  followTitle(follow: FollowItem): string {
    if (!follow.thematique) {
      return follow.titre;
    }
    return this.translocoService.getActiveLang() === 'en'
      ? follow.thematique.titre.en
      : follow.thematique.titre.fr;
  }

  onConfirmDeleteFollow(
    idPlaylist: string,
    title: string,
    artist: string,
    modalTemplate: TemplateRef<unknown>
  ) {
    this.pendingDeleteId.set(idPlaylist);
    this.pendingDeleteTitle.set(title);
    this.pendingDeleteArtist.set(artist);
    this.modalService.open(modalTemplate, { size: 'lg' });
  }

  onDeleteFollow(modal: NgbActiveModal) {
    this.userLibraryService.removeFollow(this.pendingDeleteId()).subscribe({
      next: () => {
        modal.dismiss();
        this.uiStore.showSuccess(this.translocoService.translate('selection_removed'));
      },
      error: () => {
        this.uiStore.showError(this.translocoService.translate('generic_error'));
      },
    });
  }
}
