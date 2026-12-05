import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA, PLATFORM_ID } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AdminExploreComponent } from './admin-explore.component';
import { AdminThematicPlaylistService } from '../../services/admin-thematic-playlist.service';
import { SeoService } from '../../services/seo.service';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import {
  AdminThematicPlaylists,
  ThematicPlaylistRow,
} from '../../models/admin-thematic-playlist.model';

describe('AdminExploreComponent', () => {
  let component: AdminExploreComponent;
  let fixture: ComponentFixture<AdminExploreComponent>;
  let serviceMock: { getOverview: ReturnType<typeof vi.fn> };
  let seoServiceMock: { updateCanonicalUrl: ReturnType<typeof vi.fn> };

  const chart: ThematicPlaylistRow = {
    identifiant: 'ca-cartonne',
    title: 'Ça cartonne',
    rhythm: 'weekly',
    trackCount: 39,
    belowMinimum: false,
    updatedAt: 1795900000,
    renewedAt: 1795800000,
    schedule: 'semaine',
    nextRenewalAt: 1796400000,
    removed: ['Gradur - Comme un Sheguey (Rap trap très agressif)'],
    missingCited: [],
    emptySources: ['deezer_editeur {"q":"Hits de l\'été"}'],
  };
  const rotation: ThematicPlaylistRow = {
    identifiant: 'yoga',
    title: 'Yoga & étirements',
    rhythm: 'rotation',
    trackCount: 4,
    belowMinimum: true,
    updatedAt: 1795894776,
    renewedAt: 1795894774,
    schedule: 'prochain_passage',
    nextRenewalAt: 0,
    removed: [],
    missingCited: ['Louane - maman'],
    emptySources: [],
  };
  const neverBuilt: ThematicPlaylistRow = {
    ...rotation,
    identifiant: 'saint-valentin',
    title: 'Saint-Valentin',
    rhythm: 'seasonal',
    trackCount: 0,
    updatedAt: 0,
    renewedAt: 0,
    schedule: 'hors_saison',
    missingCited: [],
  };
  const overview: AdminThematicPlaylists = {
    minimum: 30,
    playlists: [chart, rotation, neverBuilt],
    runs: [
      {
        startedAt: 1795894776,
        durationSeconds: 2001,
        built: 5,
        searches: 5,
        units: 526,
        report: ['sur-la-route : 50 titres', 'recherches YouTube du jour : 5 sur 5'],
      },
    ],
  };

  beforeEach(async () => {
    serviceMock = { getOverview: vi.fn().mockReturnValue(of(overview)) };
    seoServiceMock = { updateCanonicalUrl: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [AdminExploreComponent],
      providers: [
        getTranslocoTestingProviders(),
        provideRouter([]),
        { provide: AdminThematicPlaylistService, useValue: serviceMock },
        { provide: SeoService, useValue: seoServiceMock },
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminExploreComponent);
    component = fixture.componentInstance;
  });

  async function render(): Promise<HTMLElement> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  function rows(element: HTMLElement): HTMLTableRowElement[] {
    return Array.from(element.querySelectorAll('[data-testid="thematic-row"]'));
  }

  it('should load playlists, runs and the minimum on init', async () => {
    await render();

    expect(serviceMock.getOverview).toHaveBeenCalledTimes(1);
    expect(component.items()).toEqual([chart, rotation, neverBuilt]);
    expect(component.runs()).toEqual(overview.runs);
    expect(component.minimum()).toBe(30);
    expect(component.isLoading()).toBe(false);
  });

  it('should set the canonical URL', () => {
    fixture.detectChanges();
    expect(seoServiceMock.updateCanonicalUrl).toHaveBeenCalledWith(
      'http://localhost:4200/admin/explore'
    );
  });

  it('should set the error state on failure', async () => {
    serviceMock.getOverview.mockReturnValue(throwError(() => new Error('fail')));
    await render();

    expect(component.error()).toBe(true);
    expect(component.items()).toEqual([]);
  });

  it('should render one row per playlist, in the given order, linking to its page', async () => {
    const element = await render();
    const playlistRows = rows(element);

    expect(playlistRows).toHaveLength(3);
    expect(playlistRows[0].querySelector('a')?.getAttribute('href')).toBe('/explore/ca-cartonne');
    expect(playlistRows[1].querySelector('a')?.getAttribute('href')).toBe('/explore/yoga');
  });

  it('should summarise the counts above the list', async () => {
    const element = await render();
    const summary = element.querySelector('[data-testid="thematic-summary"]')?.textContent ?? '';

    expect(summary).toContain('3 playlists');
    // Yoga (4 tracks) and the never-built Saint-Valentin (0)
    expect(summary).toContain('2 under 30 tracks');
    expect(summary).toContain('2 to fix');
  });

  it('should flag a playlist under the minimum', async () => {
    const playlistRows = rows(await render());

    expect(playlistRows[0].querySelector('[data-testid="thematic-below-minimum"]')).toBeNull();
    expect(
      playlistRows[1].querySelector('[data-testid="thematic-below-minimum"]')?.textContent?.trim()
    ).toBe('4');
  });

  it('should show empty sources, missing named artists and removed tracks', async () => {
    const playlistRows = rows(await render());

    expect(
      playlistRows[0].querySelector('[data-testid="thematic-empty-sources"]')?.textContent
    ).toContain('Hits de l');
    expect(playlistRows[0].textContent).toContain('1 removed by the check');
    expect(
      playlistRows[1].querySelector('[data-testid="thematic-missing-cited"]')?.textContent
    ).toContain('Louane - maman');
  });

  it('should render the schedule, with the expected date when there is one', async () => {
    const playlistRows = rows(await render());
    const schedule = (row: HTMLTableRowElement) =>
      row.querySelector('[data-testid="thematic-schedule"]')?.textContent ?? '';

    expect(schedule(playlistRows[0])).toContain('Next week');
    expect(schedule(playlistRows[0])).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    expect(schedule(playlistRows[1])).toContain('At the next run');
    expect(schedule(playlistRows[2])).toContain('Out of season');
  });

  it('should show "Never built" for a playlist without renewal date', async () => {
    const playlistRows = rows(await render());
    expect(playlistRows[2].textContent).toContain('Never built');
  });

  it('should list the runs with their report', async () => {
    const element = await render();
    const runRows: HTMLTableRowElement[] = Array.from(
      element.querySelectorAll('[data-testid="thematic-run"]')
    );

    expect(runRows).toHaveLength(1);
    expect(runRows[0].textContent).toContain('33 min');
    expect(runRows[0].textContent).toContain('526');
    expect(runRows[0].textContent).toContain('2 lines');
    expect(runRows[0].textContent).toContain('sur-la-route : 50 titres');
  });

  it('should say when no run is recorded', async () => {
    serviceMock.getOverview.mockReturnValue(of({ ...overview, runs: [] }));
    const element = await render();

    expect(element.querySelector('[data-testid="thematic-runs-empty"]')).toBeTruthy();
  });

  it('should format durations in seconds under a minute, then in minutes', () => {
    expect(component.formatDuration(45)).toBe('45 s');
    expect(component.formatDuration(3030)).toBe('51 min');
  });
});
