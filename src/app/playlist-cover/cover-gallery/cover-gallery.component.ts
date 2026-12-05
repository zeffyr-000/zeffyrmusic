import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import catalog from '../playlist-cover.catalog.json';
import {
  CatalogPlaylistApi,
  CoverFamily,
  CoverFormat,
  PlaylistCoverData,
} from '../playlist-cover.model';
import { PlaylistCoverComponent } from '../playlist-cover.component';
import { COVER_FAMILY_ORDER, toPlaylistCoverData } from '../playlist-cover.utils';

/** Exported image width per format (share 1200 x 630, story 1080 x 1920). */
const EXPORT_WIDTH: Readonly<Record<CoverFormat, number>> = {
  square: 1200,
  share: 1200,
  story: 1080,
};

const FORMATS: ReadonlySet<CoverFormat> = new Set<CoverFormat>(['square', 'share', 'story']);

interface GalleryItem {
  readonly id: string;
  readonly cover: PlaylistCoverData;
}

interface GalleryFamily {
  readonly family: CoverFamily;
  readonly items: readonly GalleryItem[];
}

/**
 * Development tool: every catalogue cover, by family, in one format and size
 * (`/covers?format=share&size=320&lang=en`, `&photo=<url>` to preview photos).
 * With `?id=<playlist>` it renders a
 * single cover at export size, which `scripts/export-covers.mjs` screenshots.
 */
@Component({
  selector: 'app-cover-gallery',
  templateUrl: './cover-gallery.component.html',
  styleUrl: './cover-gallery.component.scss',
  imports: [PlaylistCoverComponent],
})
export class CoverGalleryComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly translocoService = inject(TranslocoService);

  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });

  readonly format = computed<CoverFormat>(() => {
    const value = this.params().get('format') as CoverFormat | null;
    return value && FORMATS.has(value) ? value : 'square';
  });
  readonly size = computed(() => Number(this.params().get('size')) || 180);
  readonly lang = computed(() => (this.params().get('lang') === 'en' ? 'en' : 'fr'));
  readonly exportId = computed(() => this.params().get('id'));
  /** Optional photo applied to every cover, to preview the photo treatment. */
  readonly photo = computed(() => this.params().get('photo'));
  readonly exportWidth = computed(() => EXPORT_WIDTH[this.format()]);

  readonly families = computed<readonly GalleryFamily[]>(() =>
    COVER_FAMILY_ORDER.map(family => ({
      family,
      items: this.items().filter(item => item.cover.family === family),
    }))
  );

  readonly exported = computed(
    () => this.items().find(item => item.id === this.exportId()) ?? null
  );

  private readonly items = computed<readonly GalleryItem[]>(() =>
    (catalog as CatalogPlaylistApi[]).map(row => ({
      id: row.id,
      cover: toPlaylistCoverData(row, this.lang()),
    }))
  );

  constructor() {
    inject(Meta).updateTag({ name: 'robots', content: 'noindex' });
    this.translocoService.setActiveLang(this.lang());
  }
}
