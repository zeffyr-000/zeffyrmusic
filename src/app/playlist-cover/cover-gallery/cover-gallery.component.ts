import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import catalog from '../playlist-cover.catalog.json';
import { CatalogPlaylistApi, CoverFormat, PlaylistCoverData } from '../playlist-cover.model';
import { PlaylistCoverComponent } from '../playlist-cover.component';

/** Exported image width per format (share 1200 x 630). */
const EXPORT_WIDTH: Readonly<Record<CoverFormat, number>> = {
  square: 1200,
  share: 1200,
};

const FORMATS: ReadonlySet<CoverFormat> = new Set<CoverFormat>(['square', 'share']);

/**
 * Development tool: every catalogue cover in one format and size
 * (`/covers?format=share&size=320&lang=en`).
 * With `?id=<playlist>` it renders a single cover at export size, which
 * `scripts/export-covers.mjs` screenshots.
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
  readonly exportWidth = computed(() => EXPORT_WIDTH[this.format()]);

  readonly covers = computed<readonly PlaylistCoverData[]>(() =>
    (catalog as CatalogPlaylistApi[]).map(row => ({
      id: row.id,
      title: this.lang() === 'en' ? row.titre_en : row.titre,
    }))
  );
  readonly exported = computed(
    () => this.covers().find(cover => cover.id === this.exportId()) ?? null
  );

  constructor() {
    inject(Meta).updateTag({ name: 'robots', content: 'noindex' });
    this.translocoService.setActiveLang(this.lang());
  }
}
