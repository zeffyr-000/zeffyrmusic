import { TestBed } from '@angular/core/testing';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { SearchAnalyticsService } from './search-analytics.service';

describe('SearchAnalyticsService', () => {
  const event = vi.fn();
  let service: SearchAnalyticsService;

  beforeEach(() => {
    event.mockClear();
    TestBed.configureTestingModule({
      providers: [SearchAnalyticsService, { provide: GoogleAnalyticsService, useValue: { event } }],
    });
    service = TestBed.inject(SearchAnalyticsService);
  });

  it('should send positions that start at 1', () => {
    service.answerClick('album', 'play', 2);
    service.resultClick('track', 0);

    expect(event).toHaveBeenNthCalledWith(1, 'search_answer_click', 'search', 'album_play', 2);
    expect(event).toHaveBeenNthCalledWith(2, 'search_result_click', 'search', 'track', 1);
  });

  it('should send the offered spelling and the searches without results', () => {
    service.spellingClick();
    service.noResults('xqzvbnm');

    expect(event).toHaveBeenNthCalledWith(1, 'search_suggestion_click', 'search', 'spelling');
    expect(event).toHaveBeenNthCalledWith(2, 'search_no_results', 'search', 'xqzvbnm');
  });
});
