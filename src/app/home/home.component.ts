import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { HomeAlbum, HomeInit } from '../models/album.model';
import { HomeExplore } from '../models/playlist-thematique.model';
import { InitService } from '../services/init.service';
import { isPlatformServer } from '@angular/common';
import { SeoService } from '../services/seo.service';
import { environment } from 'src/environments/environment';
import { AlbumsPageComponent } from './albums-page/albums-page.component';
import { HomePageComponent } from './home-page/home-page.component';

const HOME_ALBUMS = 6;

/** Routes / and /albums: same data, one display each */
@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  imports: [AlbumsPageComponent, HomePageComponent],
})
export class HomeComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly initService = inject(InitService);
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly seoService = inject(SeoService);
  private readonly route = inject(ActivatedRoute);
  private readonly translocoService = inject(TranslocoService);
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);

  readonly isLoading = signal(false);
  readonly listTopAlbums = signal<HomeAlbum[]>([]);
  readonly homeAlbums = computed(() => this.listTopAlbums().slice(0, HOME_ALBUMS));
  readonly explore = signal<HomeExplore | null>(null);

  protected page = '';

  ngOnInit() {
    this.isLoading.set(true);

    const url = this.route.snapshot.url.join('/');
    this.page = url === 'albums' ? 'albums' : 'home';

    this.titleService.setTitle(this.translocoService.translate('title_' + this.page));
    this.metaService.updateTag({
      name: 'description',
      content: this.translocoService.translate('meta_description_' + this.page) || '',
    });
    this.seoService.updateCanonicalUrl(`${environment.URL_BASE}${url}`);

    this.initService.getHomeInit().subscribe({
      next: (data: HomeInit | null) => {
        this.isLoading.set(false);

        // The backend can answer 200 with an unexpected body (PHP error, maintenance):
        // fall back to empty lists instead of throwing during SSR.
        const topAlbums = Array.isArray(data?.top_albums) ? data.top_albums : [];

        this.listTopAlbums.set(topAlbums);
        this.explore.set(data?.explore ?? null);

        if (!isPlatformServer(this.platformId)) {
          const path = url ? `/${url}` : '/';
          this.googleAnalyticsService.pageView(path, this.titleService.getTitle());
        }
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }
}
