import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { DefaultImageDirective } from '../../directives/default-image.directive';
import { SearchAnswer, SearchSection } from '../../models/search.model';
import { PlaylistRowComponent } from '../../playlist-showcase/playlist-row/playlist-row.component';
import { PlayerService } from '../../services/player.service';
import { SearchAnalyticsService } from '../../services/search-analytics.service';
import { SearchCardsComponent } from '../search-cards/search-cards.component';
import { SearchTracksComponent } from '../search-tracks/search-tracks.component';
import { albumCard, artistCard, asVideos, sectionLink, sectionTitle } from '../search.utils';

/** Block under the answer: a title, and albums, artists, tracks or playlists. */
@Component({
  selector: 'app-search-section',
  templateUrl: './search-section.component.html',
  styleUrl: './search-section.component.scss',
  imports: [
    DefaultImageDirective,
    PlaylistRowComponent,
    RouterLink,
    SearchCardsComponent,
    SearchTracksComponent,
    TranslocoPipe,
  ],
})
export class SearchSectionComponent {
  private readonly playerService = inject(PlayerService);
  private readonly analytics = inject(SearchAnalyticsService);

  readonly section = input.required<SearchSection>();
  /** Answers of the page: the title of the section depends on them */
  readonly answers = input<readonly SearchAnswer[]>([]);

  readonly title = computed(() => sectionTitle(this.section(), this.answers()));
  readonly link = computed(() => sectionLink(this.section()));
  readonly cards = computed(() => {
    const { cle, albums = [], artistes = [] } = this.section();
    return [
      ...albums.map(album => albumCard(album, cle !== 'albums_artiste')),
      ...artistes.map(artist => artistCard(artist)),
    ];
  });
  readonly tracks = computed(() => this.section().morceaux ?? []);
  readonly withArtist = computed(() => this.section().cle !== 'autres_morceaux');
  readonly playlists = computed(() => this.section().playlists ?? []);

  onOpen(index: number): void {
    this.analytics.resultClick(this.cards()[index].round ? 'artist' : 'album', index);
  }

  play(index: number): void {
    this.analytics.resultClick('track', index);
    this.playerService.runPlaylist(asVideos(this.tracks()), index, '');
  }
}
