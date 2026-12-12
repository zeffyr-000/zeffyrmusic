import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { map } from 'rxjs';
import { environment } from 'src/environments/environment';
import {
  LocalizedText,
  PlaylistThematique,
  PlaylistsThematiques,
} from '../models/playlist-thematique.model';
import { PlaylistThematiqueService } from '../services/playlist-thematique.service';
import { SeoService } from '../services/seo.service';
import {
  PlaylistRowComponent,
  RowPlaylist,
} from '../playlist-showcase/playlist-row/playlist-row.component';
import { isRecent, localized } from '../playlist-showcase/playlist-showcase.utils';
import { SkeletonCardComponent } from '../directives/skeleton-card/skeleton-card.component';

/** Shelf ready to display in the active language */
export interface ExploreShelf {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly playlists: RowPlaylist[];
}

/** Explore: the playlists by shelf, or those of a genre. Out of season, the API leaves the seasonal ones out. */
@Component({
  selector: 'app-explore',
  templateUrl: './explore.component.html',
  styleUrl: './explore.component.scss',
  imports: [PlaylistRowComponent, SkeletonCardComponent, TranslocoPipe],
})
export class ExploreComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly playlistThematiqueService = inject(PlaylistThematiqueService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly seoService = inject(SeoService);
  private readonly translocoService = inject(TranslocoService);
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);

  readonly isLoading = signal(true);
  readonly data = signal<PlaylistsThematiques | null>(null);

  private readonly lang = toSignal(this.translocoService.langChanges$, {
    initialValue: this.translocoService.getActiveLang(),
  });

  /** Tag selected in the URL (?tag=), one at a time */
  readonly activeTag = toSignal(this.route.queryParamMap.pipe(map(params => params.get('tag'))), {
    initialValue: this.route.snapshot.queryParamMap.get('tag'),
  });

  /** The shelves already sort by mood and activity; the other tags still work in the URL */
  readonly genres = computed(() =>
    (this.data()?.tags ?? []).filter(tag => tag.filtre_affiche && tag.type === 'genre')
  );

  readonly activeLabel = computed(() => {
    const tag = this.data()?.tags.find(t => t.tag === this.activeTag());
    return tag ? this.text(tag.libelle) : '';
  });

  readonly filtered = computed<RowPlaylist[]>(() => {
    const tag = this.activeTag();
    return tag
      ? (this.data()?.playlists ?? []).filter(p => p.tags.includes(tag)).map(p => this.withBadge(p))
      : [];
  });

  readonly shelves = computed<ExploreShelf[]>(() => {
    const data = this.data();
    const byId = new Map(data?.playlists.map(p => [p.identifiant, p]));
    return (data?.rayons ?? []).map(shelf => ({
      id: shelf.identifiant,
      title: this.text(shelf.titre),
      text: this.text(shelf.texte),
      playlists: shelf.playlists
        .map(id => byId.get(id))
        .filter((p): p is PlaylistThematique => p !== undefined)
        .map(p => this.withBadge(p)),
    }));
  });

  ngOnInit(): void {
    this.updateSeoMetadata();

    this.playlistThematiqueService.getPlaylists().subscribe({
      next: data => {
        // A 200 with an unexpected body (PHP error, maintenance) must not break SSR
        const isValid = Array.isArray(data?.rayons) && data.playlists?.length > 0;
        this.data.set(isValid ? data : null);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false),
    });

    if (isPlatformBrowser(this.platformId)) {
      this.googleAnalyticsService.pageView('/explore', this.titleService.getTitle());
    }
  }

  /** Text in the active language */
  text(value: LocalizedText): string {
    return localized(value, this.lang());
  }

  /** Selects a tag, or clears the filter when it is already selected */
  selectTag(tag: string | null): void {
    const next = tag === this.activeTag() ? null : tag;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { tag: next } });
  }

  /** Translation key of the badge, told for a week only; empty otherwise */
  badge(playlist: PlaylistThematique): string {
    return isRecent(playlist.date_maj) ? 'playlists_badge_mise_a_jour' : '';
  }

  private withBadge(playlist: PlaylistThematique): RowPlaylist {
    return { ...playlist, badge: this.badge(playlist) };
  }

  private updateSeoMetadata(): void {
    this.titleService.setTitle(this.translocoService.translate('title_explore'));
    this.metaService.updateTag({
      name: 'description',
      content: this.translocoService.translate('meta_description_explore') || '',
    });
    this.seoService.updateCanonicalUrl(`${environment.URL_BASE}explore`);
  }
}
