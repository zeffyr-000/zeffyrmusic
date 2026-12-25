import { inject, Service } from '@angular/core';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { SearchResultType } from '../models/search.model';

/** Events of the search page. Positions start at 1: the ranking is judged on them. */
@Service()
export class SearchAnalyticsService {
  private readonly googleAnalyticsService = inject(GoogleAnalyticsService);

  /** Answer at the top of the page, played or opened */
  answerClick(type: SearchResultType, action: 'play' | 'open', position: number): void {
    this.googleAnalyticsService.event(
      'search_answer_click',
      'search',
      `${type}_${action}`,
      position
    );
  }

  resultClick(type: SearchResultType, index: number): void {
    this.googleAnalyticsService.event('search_result_click', 'search', type, index + 1);
  }

  spellingClick(): void {
    this.googleAnalyticsService.event('search_suggestion_click', 'search', 'spelling');
  }

  noResults(query: string): void {
    this.googleAnalyticsService.event('search_no_results', 'search', query);
  }
}
