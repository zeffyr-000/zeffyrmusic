import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QueueStore } from '../../store';
import { createMockVideo, createMockVideos } from '../../testing/fixtures';
import { SearchTracksComponent } from './search-tracks.component';

describe('SearchTracksComponent', () => {
  let fixture: ComponentFixture<SearchTracksComponent>;
  let element: HTMLElement;

  const render = (inputs: Record<string, unknown>): void => {
    fixture = TestBed.createComponent(SearchTracksComponent);
    Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
    fixture.detectChanges();
    element = fixture.nativeElement;
  };
  const texts = (selector: string): (string | undefined)[] =>
    Array.from(element.querySelectorAll(selector), item => item.textContent?.trim());

  it('should write the album of each track, or its artist', () => {
    const tracks = [createMockVideo(), createMockVideo({ titre_album: '', duree: '-1' })];

    render({ tracks });

    expect(texts('.row-detail')).toEqual(['Album 1', 'A1']);
    expect(texts('.row-duration')).toEqual(['03:00']);
  });

  it('should write the artist first when the tracks have several', () => {
    render({ tracks: [createMockVideo()], withArtist: true });

    expect(texts('.row-detail')).toEqual(['A1 · Album 1']);
  });

  it('should number the tracks of an album', () => {
    render({ tracks: createMockVideos(2), numbered: true });

    expect(texts('.row-number')).toEqual(['1', '2']);
    expect(element.querySelector('img')).toBeNull();
    expect(element.querySelector('.row-detail')).toBeNull();
  });

  it('should tell which track is clicked, and mark the current one', () => {
    const tracks = createMockVideos(2);
    TestBed.inject(QueueStore).setQueue(tracks);
    render({ tracks });
    const played = vi.fn();
    fixture.componentInstance.played.subscribe(played);

    const rows = element.querySelectorAll<HTMLButtonElement>('button');
    rows[1].click();

    expect(played).toHaveBeenCalledWith(1);
    expect(Array.from(rows, row => row.classList.contains('active'))).toEqual([true, false]);
  });

  it('should show the video in place of a cover that no longer exists', () => {
    render({ tracks: [{ ...createMockVideo(), url_image: 'https://covers.test/lost.jpg' }] });
    const image = element.querySelector('img')!;

    image.dispatchEvent(new Event('error'));

    expect(image.src).toBe('https://img.youtube.com/vi/k1/mqdefault.jpg');
  });
});
