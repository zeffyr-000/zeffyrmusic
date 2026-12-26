import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { PlaylistThematiqueCard } from '../../models/playlist-thematique.model';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { PlaylistRowComponent, RowPlaylist } from './playlist-row.component';

function card(identifiant: string, fr: string, en = fr): PlaylistThematiqueCard {
  return {
    identifiant,
    famille: 'moments',
    titre: { fr, en },
    accroche: { fr: `Accroche ${fr}`, en: `Tagline ${en}` },
    pictogramme: 'sapin',
    ton: 0,
    artiste: '',
  };
}

const PLAYLISTS: RowPlaylist[] = [
  card('annees-80', 'Années 80', 'The ’80s'),
  { ...card('nouvel-an', 'Nouvel An', 'New Year’s Eve'), badge: 'playlists_badge_mise_a_jour' },
];

describe('PlaylistRowComponent', () => {
  let fixture: ComponentFixture<PlaylistRowComponent>;
  let element: HTMLElement;

  const texts = (selector: string): string[] =>
    Array.from(element.querySelectorAll(selector), node => (node.textContent ?? '').trim());

  function render(
    inputs: { taglines?: boolean; wrap?: boolean; eagerCovers?: number } = {},
    lang = 'fr'
  ): void {
    TestBed.inject(TranslocoService).setActiveLang(lang);
    fixture = TestBed.createComponent(PlaylistRowComponent);
    fixture.componentRef.setInput('playlists', PLAYLISTS);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    element = fixture.nativeElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlaylistRowComponent],
      providers: [
        // Same as the app: the transloco pipe follows a change of language
        getTranslocoTestingProviders({
          translocoConfig: {
            availableLangs: ['en', 'fr'],
            defaultLang: 'en',
            reRenderOnLangChange: true,
          },
        }),
        provideRouter([]),
      ],
    }).compileComponents();
  });

  it('should link each cover to its playlist, named for screen readers', () => {
    render();
    expect(Array.from(element.querySelectorAll('a'), a => a.getAttribute('href'))).toEqual([
      '/explore/annees-80',
      '/explore/nouvel-an',
    ]);
    expect(texts('h3')).toEqual(['Années 80', 'Nouvel An']);
    expect(element.querySelector('app-playlist-cover')?.getAttribute('aria-hidden')).toBe('true');
    expect(texts('.row-tagline')).toEqual([]);
  });

  it('should load at once only the covers visible on arrival', () => {
    render({ eagerCovers: 1 });
    expect(
      Array.from(element.querySelectorAll('img.cover-artwork'), img => img.getAttribute('loading'))
    ).toEqual([null, 'lazy']);
  });

  it('should write the label of a playlist under its cover, in the active language', async () => {
    render();
    expect(texts('[data-testid=playlist-badge]')).toEqual(['Mise à jour récente']);

    TestBed.inject(TranslocoService).setActiveLang('en');
    await fixture.whenStable();
    expect(texts('[data-testid=playlist-badge]')).toEqual(['Recently updated']);
  });

  it('should write the taglines and wrap on demand, in the active language', () => {
    render({ taglines: true, wrap: true }, 'en');
    expect(texts('.row-tagline')).toEqual(['Tagline The ’80s', 'Tagline New Year’s Eve']);
    expect(element.querySelector('.row-wrap')).not.toBeNull();
  });
});
