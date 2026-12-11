import { Component, booleanAttribute, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { environment } from 'src/environments/environment';
import { CoverFamily, CoverFormat, CoverTone } from './playlist-cover.model';
import {
  COVER_FAMILIES,
  coverBackground,
  coverLongestWord,
  coverMotif,
  coverTitleSize,
  coverTone,
  coverVisual,
  findPictogram,
  shapeClasses,
} from './playlist-cover.utils';

/** Shape ready to bind: its colours are CSS classes resolved against the family palette. */
interface DrawnShape {
  readonly d: string;
  readonly classes: string;
  readonly strokeWidth: number | null;
}

/**
 * Cover of a thematic playlist, drawn by the site from the catalogue data
 * (title, family, pictogram, tone). Fluid: it fills the width of its container
 * and adapts its content to the rendered size through container queries.
 */
@Component({
  selector: 'app-playlist-cover',
  templateUrl: './playlist-cover.component.html',
  styleUrl: './playlist-cover.component.scss',
  imports: [TranslocoPipe],
  host: {
    '[class.cover-square]': "format() === 'square'",
    '[class.cover-share]': "format() === 'share'",
    '[class.cover-flat]': '!rounded()',
    '[class.cover-untitled]': 'untitled()',
    '[class.cover-labelled]': '!!label()',
    '[style.--cover-bg]': 'background()',
    '[style.--cover-accent]': 'palette().accent',
    '[style.--cover-deep]': 'palette().deep',
    '[style.--cover-longest]': 'longestWord()',
    '[attr.role]': "decorative() ? null : 'img'",
    '[attr.aria-label]': 'decorative() ? null : title()',
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
  },
})
export class PlaylistCoverComponent {
  // Inputs
  readonly title = input.required<string>();
  /** Replaces the family name above the title, and stays readable on small covers */
  readonly label = input<string | null | undefined>(null);
  readonly family = input.required<CoverFamily>();
  readonly pictogram = input<string | null | undefined>(null);
  readonly tone = input<CoverTone | null | undefined>(null);
  readonly imageUrl = input<string | null | undefined>(null);
  readonly format = input<CoverFormat>('square');
  /** True when the title is already written next to the cover (cards, lists). */
  readonly decorative = input(false, { transform: booleanAttribute });
  /** Square cover without its title, pictogram centred: only for the featured playlist, whose title is written beside it. */
  readonly untitled = input(false, { transform: booleanAttribute });
  /** False for exported images (share): square corners. */
  readonly rounded = input(true, { transform: booleanAttribute });

  /** Light logo printed on the share format. */
  readonly brandUrl = `${environment.URL_ASSETS}assets/img/logo_light.png`;

  // Computed
  readonly palette = computed(() => COVER_FAMILIES[this.family()]);
  readonly background = computed(() =>
    coverBackground(this.family(), coverTone(this.title(), this.tone()))
  );
  readonly visual = computed(() =>
    coverVisual({ pictogram: this.pictogram(), imageUrl: this.imageUrl() })
  );
  readonly motif = computed(() => coverMotif(this.title()));
  readonly titleSize = computed(() => coverTitleSize(this.title()));
  readonly longestWord = computed(() => coverLongestWord(this.title()));
  readonly familyKey = computed(() => `cover_family_${this.family()}`);
  readonly pictogramTransform = computed(() => findPictogram(this.pictogram())?.transform ?? null);
  readonly shapes = computed<readonly DrawnShape[]>(() =>
    (findPictogram(this.pictogram())?.shapes ?? []).map(shape => ({
      d: shape.d,
      classes: shapeClasses(shape.fill, shape.stroke),
      strokeWidth: shape.strokeWidth ?? null,
    }))
  );
}
