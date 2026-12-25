import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { SearchService } from './search.service';
import { environment } from '../../environments/environment';
import { SearchResults, SearchSuggestion } from '../models/search.model';
import { makeStateKey, PLATFORM_ID, TransferState } from '@angular/core';
import { createSearchResults } from '../testing/fixtures';
import { provideHttpTesting } from '../testing/http-testing';

describe('SearchService', () => {
  describe('Browser context', () => {
    let service: SearchService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [],
        providers: [
          SearchService,
          { provide: PLATFORM_ID, useValue: 'browser' },
          ...provideHttpTesting(),
        ],
      });

      service = TestBed.inject(SearchService);
      httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      httpMock.verify();
    });

    it('should send the search in the query string', () => {
      const results = createSearchResults({ correction: 'AC/DC' });
      let received: SearchResults | null = null;

      service.search('ac/dc').subscribe(data => (received = data));
      const req = httpMock.expectOne(environment.URL_SERVER + 'json/search?q=ac%2Fdc');
      req.flush(results);

      expect(req.request.method).toBe('GET');
      expect(received).toEqual(results);
    });

    it('should ask for the page completed by YouTube', () => {
      const results = createSearchResults();
      let received: SearchResults | null = null;

      service.searchYoutube('ac/dc').subscribe(data => (received = data));
      httpMock.expectOne(environment.URL_SERVER + 'json/search/youtube?q=ac%2Fdc').flush(results);

      expect(received).toEqual(results);
    });

    it('should fetch the suggestions, for the titles of the language', () => {
      const suggestions: SearchSuggestion[] = [
        { type: 'artiste', nom: 'AC/DC', id_artiste: '1', id_artiste_deezer: '2' },
      ];
      let received: SearchSuggestion[] = [];

      service.suggestions('ac/dc', 'en').subscribe(data => (received = data));
      httpMock
        .expectOne(environment.URL_SERVER + 'recherche2?q=ac%2Fdc&lang=en')
        .flush(suggestions);

      expect(received).toEqual(suggestions);
    });

    it('should use the results of the server once, then ask again', () => {
      const results = createSearchResults({ suggestion: 'Queen' });
      TestBed.inject(TransferState).set(makeStateKey<SearchResults>('search-quen'), results);
      let received: SearchResults | null = null;

      service.search('quen').subscribe(data => (received = data));
      httpMock.expectNone(environment.URL_SERVER + 'json/search?q=quen');
      expect(received).toEqual(results);

      service.search('quen').subscribe();
      httpMock.expectOne(environment.URL_SERVER + 'json/search?q=quen').flush(results);
    });
  });

  describe('Server context', () => {
    let service: SearchService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [],
        providers: [
          SearchService,
          { provide: PLATFORM_ID, useValue: 'server' },
          ...provideHttpTesting(),
        ],
      });

      service = TestBed.inject(SearchService);
      httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      httpMock.verify();
    });

    it('should keep the results for the browser', () => {
      const results = createSearchResults();

      service.search('queen').subscribe();
      httpMock.expectOne(environment.URL_SERVER + 'json/search?q=queen').flush(results);

      const key = makeStateKey<SearchResults | null>('search-queen');
      expect(TestBed.inject(TransferState).get(key, null)).toEqual(results);
    });
  });
});
