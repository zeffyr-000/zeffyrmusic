import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Params } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { describe, it, expect, beforeEach } from 'vitest';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import { CoverGalleryComponent } from './cover-gallery.component';

describe('CoverGalleryComponent', () => {
  let fixture: ComponentFixture<CoverGalleryComponent>;
  let component: CoverGalleryComponent;
  let queryParams: BehaviorSubject<Params>;

  async function create(params: Params): Promise<void> {
    queryParams = new BehaviorSubject<Params>(params);
    const queryParamMap = new BehaviorSubject(convertToParamMap(params));
    queryParams.subscribe(value => queryParamMap.next(convertToParamMap(value)));
    await TestBed.configureTestingModule({
      imports: [CoverGalleryComponent],
      providers: [
        getTranslocoTestingProviders(),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap,
            snapshot: { queryParamMap: convertToParamMap(params) },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(CoverGalleryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(() => TestBed.resetTestingModule());

  it('should list the 93 catalogue covers by family, in square format by default', async () => {
    await create({});
    expect(component.format()).toBe('square');
    expect(component.size()).toBe(180);
    expect(component.families().map(group => group.family)).toEqual([
      'genres',
      'eras',
      'moods',
      'activities',
      'moments',
      'artists',
    ]);
    expect(fixture.nativeElement.querySelectorAll('app-playlist-cover')).toHaveLength(93);
  });

  it('should render a single cover at export size when an id is given', async () => {
    await create({ id: 'annees-80', format: 'share' });
    expect(component.exported()?.cover.title).toBe('Années 80');
    expect(component.exportWidth()).toBe(1200);
    const covers = fixture.nativeElement.querySelectorAll(
      '[data-testid="cover-export"] app-playlist-cover'
    );
    expect(covers).toHaveLength(1);
    expect(covers[0].classList).toContain('cover-flat');
  });

  it('should use English titles and ignore unknown formats', async () => {
    await create({ lang: 'en', format: 'poster', size: '96' });
    expect(component.lang()).toBe('en');
    expect(component.format()).toBe('square');
    expect(component.size()).toBe(96);
    expect(component.families()[4].items[0].cover.title).toBe('Christmas in Song');
  });

  it('should apply a preview photo to every cover', async () => {
    await create({ photo: 'https://example.com/photo.jpg' });
    expect(component.photo()).toBe('https://example.com/photo.jpg');
    expect(fixture.nativeElement.querySelectorAll('img.cover-photo')).toHaveLength(93);
  });
});
