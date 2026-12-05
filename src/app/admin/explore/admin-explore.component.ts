import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Observable, map, tap } from 'rxjs';
import { AbstractAdminListPage } from '../abstract-admin-list-page';
import { AdminListShellComponent } from '../admin-list-shell/admin-list-shell.component';
import { AdminThematicPlaylistService } from '../../services/admin-thematic-playlist.service';
import { ThematicPlaylistRow, ThematicRun } from '../../models/admin-thematic-playlist.model';

/**
 * Daily build of the thematic playlists (end of cron:jour4): one long list in catalogue order with
 * the schedule and last build report of each playlist, then the latest runs. The cron response is
 * not kept in production, so this page is the only place to follow the build.
 */
@Component({
  selector: 'app-admin-explore',
  templateUrl: './admin-explore.component.html',
  imports: [DatePipe, RouterLink, TranslocoPipe, AdminListShellComponent],
})
export class AdminExploreComponent extends AbstractAdminListPage<ThematicPlaylistRow> {
  private readonly adminThematicPlaylistService = inject(AdminThematicPlaylistService);

  protected readonly titleKey = 'admin_thematic_title';
  protected readonly canonicalPath = 'admin/explore';

  readonly runs = signal<ThematicRun[]>([]);
  readonly minimum = signal(0);

  readonly belowMinimumCount = computed(() => this.items().filter(p => p.belowMinimum).length);
  readonly attentionCount = computed(() => this.items().filter(p => this.needsAttention(p)).length);

  protected fetchItems(): Observable<ThematicPlaylistRow[]> {
    return this.adminThematicPlaylistService.getOverview().pipe(
      tap(overview => {
        this.runs.set(overview.runs);
        this.minimum.set(overview.minimum);
      }),
      map(overview => overview.playlists)
    );
  }

  /** A source came back empty or a named artist is missing: the recipe needs a fix. */
  needsAttention(playlist: ThematicPlaylistRow): boolean {
    return playlist.emptySources.length > 0 || playlist.missingCited.length > 0;
  }

  /** "45 s" under a minute, then whole minutes. */
  formatDuration(seconds: number): string {
    return seconds < 60 ? `${seconds} s` : `${Math.round(seconds / 60)} min`;
  }
}
