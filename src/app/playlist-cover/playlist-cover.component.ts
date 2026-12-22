import { Component, booleanAttribute, computed, input } from '@angular/core';
import { environment } from 'src/environments/environment';
import { CoverFormat } from './playlist-cover.model';
import {
  COVER_ONE_LINE_MAX,
  coverArtwork,
  coverArtworkUrl,
  coverShareTitleSize,
  coverTitle,
  coverTitleSize,
} from './playlist-cover.utils';

/**
 * Cover of a thematic playlist: its drawing (assets/covers/art), with the title written over it.
 * Fluid: it fills the width of its container, and drops the title under 100 px.
 */
@Component({
  selector: 'app-playlist-cover',
  templateUrl: './playlist-cover.component.html',
  styleUrl: './playlist-cover.component.scss',
  host: {
    '[class.cover-square]': "format() === 'square'",
    '[class.cover-share]': "format() === 'share'",
    '[class.cover-flat]': '!rounded()',
    '[class.cover-untitled]': 'untitled()',
    '[class.cover-two-lines]': 'twoLines()',
    '[class.cover-wide-fade]': '!!artwork().wideFade',
    '[style.--cover-text]': 'artwork().text',
    '[style.--cover-shade]': 'artwork().shade',
    '[style.--cover-strength]': "artwork().strength + '%'",
    '[style.--cover-panel]': 'artwork().panel',
    '[style.--cover-title-size]': "titleSize() + 'cqw'",
    '[attr.role]': "decorative() ? null : 'img'",
    '[attr.aria-label]': 'decorative() ? null : title()',
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
  },
})
export class PlaylistCoverComponent {
  /** Playlist identifiant: names its drawing and its colours */
  readonly playlistId = input.required<string>();
  readonly title = input.required<string>();
  /** Written above the title, and stays readable on small covers */
  readonly label = input<string | null | undefined>(null);
  readonly format = input<CoverFormat>('square');
  /** True when the title is already written next to the cover, or given to screen readers by the card. */
  readonly decorative = input(false, { transform: booleanAttribute });
  /** The drawing alone, for a cover whose title (and artist of the month) is written beside it. */
  readonly untitled = input(false, { transform: booleanAttribute });
  /** Loads the drawing at once: for the main cover of a page. */
  readonly priority = input(false, { transform: booleanAttribute });
  /** False for exported images: square corners. */
  readonly rounded = input(true, { transform: booleanAttribute });

  readonly artwork = computed(() => coverArtwork(this.playlistId()));
  readonly artworkUrl = computed(() => coverArtworkUrl(this.playlistId()));
  readonly writtenTitle = computed(() => coverTitle(this.title()));
  readonly titleSize = computed(() =>
    this.format() === 'share'
      ? coverShareTitleSize(this.writtenTitle())
      : coverTitleSize(this.writtenTitle())
  );
  /** A label counts as a line: the gradient must reach it. */
  readonly twoLines = computed(() => !!this.label() || this.title().length > COVER_ONE_LINE_MAX);
  /** Logo of the share format, dark on a light panel. */
  readonly brandUrl = computed(
    () =>
      `${environment.URL_ASSETS}assets/covers/logo_${this.artwork().lightPanel ? 'dark' : 'light'}.png`
  );
}
