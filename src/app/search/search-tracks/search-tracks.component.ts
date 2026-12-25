import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { SearchTrack } from '../../models/search.model';
import { ToMMSSPipe } from '../../pipes/to-mmss.pipe';
import { QueueStore } from '../../store';
import { showVideoImage, trackImage } from '../search.utils';

/** Compact rows that play: beside the answer, and in the sections. */
@Component({
  selector: 'app-search-tracks',
  templateUrl: './search-tracks.component.html',
  styleUrl: './search-tracks.component.scss',
  imports: [ToMMSSPipe],
})
export class SearchTracksComponent {
  readonly queueStore = inject(QueueStore);

  protected readonly showVideoImage = showVideoImage;

  readonly tracks = input.required<readonly SearchTrack[]>();
  /** Track numbers in place of the covers: an album */
  readonly numbered = input(false, { transform: booleanAttribute });
  /** Writes the artist before the album: tracks from several artists */
  readonly withArtist = input(false, { transform: booleanAttribute });
  /** Two columns when there is room */
  readonly wide = input(false, { transform: booleanAttribute });

  /** Position of the clicked track in the list */
  readonly played = output<number>();

  readonly rows = computed(() =>
    this.tracks().map(track => ({
      key: track.key,
      title: track.titre,
      image: trackImage(track),
      detail: this.detail(track),
      duration: Number(track.duree) > 0 ? track.duree : '',
    }))
  );

  private detail(track: SearchTrack): string {
    if (this.numbered()) {
      return '';
    }
    const parts = this.withArtist() ? [track.artiste, track.titre_album] : [track.titre_album];
    return parts.filter(Boolean).join(' · ') || track.artiste;
  }
}
