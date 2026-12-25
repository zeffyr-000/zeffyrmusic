import { Component, booleanAttribute, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DefaultImageDirective } from '../../directives/default-image.directive';
import { SearchCard } from '../search.utils';

/** Grid of albums or artists. */
@Component({
  selector: 'app-search-cards',
  templateUrl: './search-cards.component.html',
  styleUrl: './search-cards.component.scss',
  imports: [RouterLink, DefaultImageDirective],
})
export class SearchCardsComponent {
  readonly cards = input.required<readonly SearchCard[]>();
  /** One swipeable row on phones */
  readonly row = input(false, { transform: booleanAttribute });

  /** Position of the opened card in the list */
  readonly opened = output<number>();
}
