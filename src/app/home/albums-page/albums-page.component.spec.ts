import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { HomeAlbum } from '../../models/album.model';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { AlbumsPageComponent } from './albums-page.component';

const ALBUMS: HomeAlbum[] = [
  {
    id: '1',
    id_playlist: '100',
    titre: 'Brel',
    artiste: 'Ycare',
    description: '',
    url_image: 'a.jpg',
  },
  { id: '2', id_playlist: '101', titre: 'Jazz', description: '', url_image: 'b.jpg' },
];

describe('AlbumsPageComponent', () => {
  let fixture: ComponentFixture<AlbumsPageComponent>;
  let element: HTMLElement;

  const texts = (selector: string): string[] =>
    Array.from(element.querySelectorAll(selector), node => (node.textContent ?? '').trim());

  function render(albums: HomeAlbum[], isLoading = false): void {
    TestBed.inject(TranslocoService).setActiveLang('fr');
    fixture = TestBed.createComponent(AlbumsPageComponent);
    fixture.componentRef.setInput('albums', albums);
    fixture.componentRef.setInput('isLoading', isLoading);
    fixture.detectChanges();
    element = fixture.nativeElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlbumsPageComponent],
      providers: [getTranslocoTestingProviders(), provideRouter([])],
    }).compileComponents();
  });

  it('should rank the albums and link each one to its playlist', () => {
    render(ALBUMS);
    expect(texts('h1')).toEqual(['Le top 50 des albums']);
    expect(texts('.album-rank')).toEqual(['1', '2']);
    expect(texts('.album-title')).toEqual(['Brel', 'Jazz']);
    expect(Array.from(element.querySelectorAll('a'), a => a.getAttribute('href'))).toEqual([
      '/playlist/100',
      '/playlist/101',
    ]);
  });

  it('should leave the artist out of a compilation', () => {
    render(ALBUMS);
    expect(texts('.album-artist')).toEqual(['Ycare']);
  });

  it('should show a skeleton while loading, under the title', () => {
    render([], true);
    expect(texts('h1')).toEqual(['Le top 50 des albums']);
    expect(element.querySelector('app-skeleton-card')).not.toBeNull();
    expect(element.querySelector('.empty-state')).toBeNull();
  });

  it('should say so when the ranking is not available', () => {
    render([]);
    expect(element.querySelector('.empty-state')).not.toBeNull();
    expect(element.querySelector('ol')).toBeNull();
  });
});
