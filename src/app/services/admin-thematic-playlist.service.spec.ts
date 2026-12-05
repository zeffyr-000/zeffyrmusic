import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AdminThematicPlaylistService } from './admin-thematic-playlist.service';
import { environment } from '../../environments/environment';
import { AdminThematicPlaylistsApi } from '../models/admin-thematic-playlist.model';
import { provideHttpTesting } from '../testing/http-testing';

describe('AdminThematicPlaylistService', () => {
  let service: AdminThematicPlaylistService;
  let httpMock: HttpTestingController;

  const mockApiResponse: AdminThematicPlaylistsApi = {
    minimum: 30,
    playlists: [
      {
        identifiant: 'ca-cartonne',
        titre: 'Ça cartonne',
        actualisation: 'flux',
        hebdomadaire: true,
        publiee: false,
        id_playlist: 80601,
        titres: 39,
        date_maj: 1795900000,
        date_renouvellement: 1795800000,
        planning: 'semaine',
        prochaine: 1796400000,
        etat: {
          date: 1795900000,
          titres: 39,
          retires: [],
          cites_absents: [],
          sources_vides: ['deezer_editeur {"q":"Hits de l\'été"}'],
          renouvellement: false,
        },
      },
      {
        identifiant: 'yoga',
        titre: 'Yoga & étirements',
        actualisation: 'rotation',
        hebdomadaire: false,
        publiee: false,
        id_playlist: 80668,
        titres: 4,
        date_maj: 1795894776,
        date_renouvellement: 1795894774,
        planning: 'mois_prochain',
        prochaine: 1796079600,
        etat: null,
      },
      {
        identifiant: 'noel-en-chansons',
        titre: 'Noël en chansons',
        actualisation: 'saisonniere',
        hebdomadaire: false,
        publiee: false,
        id_playlist: 0,
        titres: 0,
        date_maj: 0,
        date_renouvellement: 0,
        planning: 'prochain_passage',
        prochaine: 0,
        etat: null,
      },
    ],
    passages: [
      {
        date_debut: 1795894776,
        duree: 2001,
        fabriquees: 5,
        recherches: 5,
        unites: 526,
        bilan: ['sur-la-route : 50 titres', 'recherches YouTube du jour : 5 sur 5'],
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AdminThematicPlaylistService, ...provideHttpTesting()],
    });

    service = TestBed.inject(AdminThematicPlaylistService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch and map playlists and runs', () => {
    service.getOverview().subscribe(overview => {
      expect(overview.minimum).toBe(30);
      expect(overview.playlists).toHaveLength(3);
      expect(overview.playlists[0]).toEqual({
        identifiant: 'ca-cartonne',
        title: 'Ça cartonne',
        rhythm: 'weekly',
        trackCount: 39,
        belowMinimum: false,
        updatedAt: 1795900000,
        renewedAt: 1795800000,
        schedule: 'semaine',
        nextRenewalAt: 1796400000,
        removed: [],
        missingCited: [],
        emptySources: ['deezer_editeur {"q":"Hits de l\'été"}'],
      });
      expect(overview.runs).toEqual([
        {
          startedAt: 1795894776,
          durationSeconds: 2001,
          built: 5,
          searches: 5,
          units: 526,
          report: ['sur-la-route : 50 titres', 'recherches YouTube du jour : 5 sur 5'],
        },
      ]);
    });

    const req = httpMock.expectOne(environment.URL_SERVER + 'admin/explore');
    expect(req.request.method).toBe('GET');
    req.flush(mockApiResponse);
  });

  it('should derive the rhythm and flag playlists under the minimum', () => {
    service.getOverview().subscribe(overview => {
      const [chart, rotation, seasonal] = overview.playlists;
      expect(chart.rhythm).toBe('weekly');
      expect(rotation.rhythm).toBe('rotation');
      expect(rotation.belowMinimum).toBe(true);
      expect(seasonal.rhythm).toBe('seasonal');
    });

    httpMock.expectOne(environment.URL_SERVER + 'admin/explore').flush(mockApiResponse);
  });

  it('should map a monthly feed and default an empty report to empty lists', () => {
    const feed = {
      ...mockApiResponse.playlists[0],
      hebdomadaire: false,
      etat: null,
    };

    service.getOverview().subscribe(overview => {
      expect(overview.playlists[0].rhythm).toBe('monthly_feed');
      expect(overview.playlists[0].removed).toEqual([]);
      expect(overview.playlists[0].missingCited).toEqual([]);
      expect(overview.playlists[0].emptySources).toEqual([]);
    });

    httpMock
      .expectOne(environment.URL_SERVER + 'admin/explore')
      .flush({ ...mockApiResponse, playlists: [feed] });
  });
});
