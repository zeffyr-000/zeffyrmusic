import { Component, inject, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { SearchSuggestion } from '../models/search.model';
import { coverArtworkUrl } from '../playlist-cover/playlist-cover.utils';
import { showcaseCard } from '../playlist-showcase/playlist-showcase.utils';
import { Observable, of, OperatorFunction } from 'rxjs';
import {
  debounceTime,
  switchMap,
  filter,
  distinctUntilChanged,
  map,
  catchError,
} from 'rxjs/operators';
import { SearchService } from '../services/search.service';
import { withoutSlash } from '../utils';
import { FormsModule } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { DefaultImageDirective } from '../directives/default-image.directive';
import { NgbTypeahead } from '@ng-bootstrap/ng-bootstrap';

/** Unified result item for the typeahead dropdown */
export interface SearchResultItem {
  type: 'all' | 'artist' | 'playlist' | 'album';
  label: string;
  /** Written after the type: the artist of an album */
  detail?: string | null;
  imageUrl?: string;
  navigateUrl: string;
}

function suggestionItem(suggestion: SearchSuggestion, lang: string): SearchResultItem {
  switch (suggestion.type) {
    case 'artiste':
      return {
        type: 'artist',
        label: suggestion.nom,
        imageUrl: `https://api.deezer.com/artist/${suggestion.id_artiste_deezer}/image`,
        navigateUrl: '/artist/' + suggestion.id_artiste,
      };
    case 'playlist': {
      const { id, title } = showcaseCard(suggestion.playlist, lang);
      return {
        type: 'playlist',
        label: title,
        imageUrl: coverArtworkUrl(id),
        navigateUrl: '/explore/' + id,
      };
    }
    case 'album':
      return {
        type: 'album',
        label: suggestion.titre,
        detail: suggestion.artiste,
        imageUrl: suggestion.url_image,
        navigateUrl: '/playlist/' + suggestion.id_playlist,
      };
  }
}

@Component({
  selector: 'app-search-bar',
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss',
  imports: [FormsModule, TranslocoPipe, DefaultImageDirective, NgbTypeahead],
})
export class SearchBarComponent {
  private readonly searchService = inject(SearchService);
  private readonly router = inject(Router);
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);
  private readonly translocoService = inject(TranslocoService);

  readonly query = signal('');

  @ViewChild('typeaheadInstance', { static: true }) typeaheadInstance!: NgbTypeahead;

  constructor() {
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(event => this.showSearchOf(event.urlAfterRedirects));
  }

  /** The search page shows what it searches for, ready to be changed; the other pages an empty bar */
  private showSearchOf(url: string): void {
    const [, encoded] = /^\/search\/([^/?#]+)/.exec(url) ?? [];
    const searched = encoded ? decodeURIComponent(encoded) : '';
    if (withoutSlash(this.query().trim()) !== searched) {
      this.query.set(searched);
    }
  }

  /** NgbTypeahead search function — returns an Observable of SearchResultItem[] */
  searchTypeahead: OperatorFunction<string, readonly SearchResultItem[]> = (
    text$: Observable<string>
  ) =>
    text$.pipe(
      debounceTime(300),
      map(term => term.trim()),
      distinctUntilChanged(),
      filter(term => term.length >= 2),
      switchMap(term => {
        const lang = this.translocoService.getActiveLang();
        return this.searchService.suggestions(term, lang).pipe(
          map((suggestions): SearchResultItem[] => [
            { type: 'all', label: term, navigateUrl: '/search/' + withoutSlash(term) },
            ...suggestions.map(suggestion => suggestionItem(suggestion, lang)),
          ]),
          catchError(() => of([]))
        );
      })
    );

  /** Formatter for the input field — keep it clean after selection */
  inputFormatter = (value: SearchResultItem | string): string =>
    typeof value === 'string' ? value : '';

  /** Formatter for the dropdown items — return the label text */
  resultFormatter = (item: SearchResultItem): string => item.label;

  /** Handle typeahead item selection */
  onSelect(event: { item: SearchResultItem; preventDefault: () => void }): void {
    event.preventDefault();

    const item = event.item;
    this.googleAnalyticsService.event('search_suggestion_click', 'search', item.type);

    if (item.type !== 'all') {
      this.googleAnalyticsService.pageView('/recherche?q=' + this.getQuerystr(), 'Recherche');
      this.query.set('');
    }

    this.router.navigate([item.navigateUrl]);
  }

  /** Handle Enter key — navigate to full search results if no typeahead item is active */
  onSubmit(): void {
    if (this.typeaheadInstance.activeDescendant) {
      return;
    }

    const trimmed = this.query().trim();
    if (trimmed.length < 2) {
      return;
    }

    this.typeaheadInstance.dismissPopup();
    void this.router.navigate(['/search', withoutSlash(trimmed)]);
  }

  getQuerystr(): string {
    return encodeURIComponent(this.query());
  }
}
