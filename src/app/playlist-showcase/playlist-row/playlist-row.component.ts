import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PlaylistThematiqueCard } from '../../models/playlist-thematique.model';
import { PlaylistCoverComponent } from '../../playlist-cover/playlist-cover.component';
import { showcaseCard } from '../playlist-showcase.utils';

/** Playlist of a row, with the translation key of the short label written under its cover, if any */
export type RowPlaylist = PlaylistThematiqueCard & { readonly badge?: string };

/** Titled covers: six per row on a laptop, a swipeable row on phones. */
@Component({
  selector: 'app-playlist-row',
  templateUrl: './playlist-row.component.html',
  styleUrl: './playlist-row.component.scss',
  imports: [RouterLink, PlaylistCoverComponent, TranslocoPipe],
})
export class PlaylistRowComponent {
  private readonly translocoService = inject(TranslocoService);

  readonly playlists = input.required<readonly RowPlaylist[]>();
  /** Writes the whole tagline under each cover */
  readonly taglines = input(false, { transform: booleanAttribute });
  /** Two columns on phones instead of a swipeable row: for a list to go through */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** Number of covers visible on arrival, loaded at once: for a row at the top of its page */
  readonly eagerCovers = input(0);

  private readonly lang = toSignal(this.translocoService.langChanges$, {
    initialValue: this.translocoService.getActiveLang(),
  });

  readonly cards = computed(() =>
    this.playlists().map(playlist => ({
      ...showcaseCard(playlist, this.lang()),
      badge: playlist.badge ?? '',
    }))
  );
}
