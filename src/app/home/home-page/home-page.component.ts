import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { HomeAlbum } from '../../models/album.model';
import { HomeExplore } from '../../models/playlist-thematique.model';
import { DefaultImageDirective } from '../../directives/default-image.directive';
import { SkeletonCardComponent } from '../../directives/skeleton-card/skeleton-card.component';
import { PlaylistHighlightsComponent } from '../../playlist-showcase/playlist-highlights/playlist-highlights.component';
import { PlaylistRowComponent } from '../../playlist-showcase/playlist-row/playlist-row.component';
import { AuthStore } from '../../store';

/** Home page: the featured playlist, the current ones, one playlist per family, then the top albums. */
@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
  imports: [
    RouterLink,
    DefaultImageDirective,
    PlaylistHighlightsComponent,
    PlaylistRowComponent,
    SkeletonCardComponent,
    TranslocoPipe,
  ],
})
export class HomePageComponent {
  readonly authStore = inject(AuthStore);

  readonly explore = input<HomeExplore | null>(null);
  readonly albums = input<HomeAlbum[]>([]);
  readonly isLoading = input(false);

  /** For visitors only: same text all year and on every device, for search engines */
  readonly about = [
    { key: 'home_apropos_gratuit', icon: 'music_note' },
    { key: 'home_apropos_playlists', icon: 'queue_music' },
    { key: 'home_apropos_albums', icon: 'album' },
  ];

  readonly families = computed(() => this.explore()?.rangee ?? []);
}
