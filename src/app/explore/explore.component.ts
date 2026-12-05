import {
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
import { PlaylistCoverComponent } from '../playlist-cover/playlist-cover.component';
import { PlaylistCoverData } from '../playlist-cover/playlist-cover.model';
import { thematiqueCover } from '../playlist-cover/playlist-cover.utils';
import { SkeletonCardComponent } from '../directives/skeleton-card/skeleton-card.component';

const DAY = 86400;
const NEW_DAYS = 30;
const UPDATED_DAYS = 7;
const SOON_DAYS = 30;

export type PlaylistBadge = 'bientot' | 'nouveau' | 'mise_a_jour';

/** Sections of /explore; each playlist appears in one section at most */
export interface PlaylistSections {
  deSaison: PlaylistThematique[];
  tops: PlaylistThematique[];
  misesAJour: PlaylistThematique[];
}

@Component({
  selector: 'app-explore',
  templateUrl: './explore.component.html',
  styleUrl: './explore.component.scss',
  imports: [
    RouterLink,
    NgTemplateOutlet,
    PlaylistCoverComponent,
    SkeletonCardComponent,
    TranslocoPipe,
  ],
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
  private readonly now = Math.floor(Date.now() / 1000);

  private readonly lang = toSignal(this.translocoService.langChanges$, {
    initialValue: this.translocoService.getActiveLang(),
  });

  /** Tag selected in the URL (?tag=), one at a time */
  readonly activeTag = toSignal(this.route.queryParamMap.pipe(map(params => params.get('tag'))), {
    initialValue: this.route.snapshot.queryParamMap.get('tag'),
  });

  readonly filterTags = computed(() => (this.data()?.tags ?? []).filter(tag => tag.filtre_affiche));

  readonly filtered = computed(() => {
    const tag = this.activeTag();
    return tag ? (this.data()?.playlists ?? []).filter(p => p.tags.includes(tag)) : [];
  });

  readonly sections = computed(() => {
    const data = this.data();
    return data ? this.buildSections(data) : null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.metaService.removeTag('name="robots"'));
  }

  ngOnInit(): void {
    this.updateSeoMetadata();

    this.playlistThematiqueService.getPlaylists().subscribe({
      next: data => {
        // A 200 with an unexpected body (PHP error, maintenance) must not break SSR
        this.data.set(Array.isArray(data?.playlists) ? data : null);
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
    return this.lang() === 'en' ? value.en : value.fr;
  }

  /** Cover of a playlist card, drawn from its catalogue fields in the active language */
  cover(playlist: PlaylistThematique): PlaylistCoverData {
    return thematiqueCover(playlist, this.lang());
  }

  /** Selects a tag, or clears the filter when it is already selected */
  selectTag(tag: string | null): void {
    const next = tag === this.activeTag() ? null : tag;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { tag: next } });
  }

  /** A seasonal playlist whose window opens within SOON_DAYS comes first: it is also recently updated */
  badge(playlist: PlaylistThematique): PlaylistBadge | null {
    const soon = playlist.prochain_affichage - this.now;
    if (playlist.prochain_affichage > 0 && soon > 0 && soon <= SOON_DAYS * DAY) {
      return 'bientot';
    }
    if (playlist.date_creation > 0 && this.now - playlist.date_creation < NEW_DAYS * DAY) {
      return 'nouveau';
    }
    if (playlist.date_maj > 0 && this.now - playlist.date_maj < UPDATED_DAYS * DAY) {
      return 'mise_a_jour';
    }
    return null;
  }

  /**
   * Seasonal selection of the period, then the monthly feeds, then the rest by last update.
   * The featured playlist of the day belongs to the home page. Seasonal playlists outside
   * their period are only reachable through the filters and their own page.
   */
  private buildSections(data: PlaylistsThematiques): PlaylistSections {
    const byId = new Map(data.playlists.map(p => [p.identifiant, p]));
    const seasonal = new Set(data.aussi);
    const rest = data.playlists.filter(
      p => !seasonal.has(p.identifiant) && p.actualisation !== 'saisonniere'
    );

    return {
      deSaison: data.aussi
        .map(id => byId.get(id))
        .filter((p): p is PlaylistThematique => p !== undefined),
      tops: rest.filter(p => p.actualisation === 'flux'),
      misesAJour: rest
        .filter(p => p.actualisation !== 'flux')
        .sort((a, b) => b.date_maj - a.date_maj),
    };
  }

  /** Hidden while under construction: noindex, no link from the site */
  private updateSeoMetadata(): void {
    this.titleService.setTitle(this.translocoService.translate('title_explore'));
    this.metaService.updateTag({
      name: 'description',
      content: this.translocoService.translate('meta_description_explore') || '',
    });
    this.metaService.updateTag({ name: 'robots', content: 'noindex' });
    this.seoService.updateCanonicalUrl(`${environment.URL_BASE}explore`);
  }
}
