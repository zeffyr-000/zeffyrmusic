import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { HomeAlbum } from '../../models/album.model';
import { DefaultImageDirective } from '../../directives/default-image.directive';
import { SkeletonCardComponent } from '../../directives/skeleton-card/skeleton-card.component';

/** Images loaded at once: the first two rows of a laptop */
const EAGER_IMAGES = 12;

/** Page /albums: the ranking as a list on phones, as a grid of covers beyond. */
@Component({
  selector: 'app-albums-page',
  templateUrl: './albums-page.component.html',
  styleUrl: './albums-page.component.scss',
  imports: [RouterLink, DefaultImageDirective, SkeletonCardComponent, TranslocoPipe],
})
export class AlbumsPageComponent {
  readonly albums = input<HomeAlbum[]>([]);
  readonly isLoading = input(false);

  readonly eagerImages = EAGER_IMAGES;
}
