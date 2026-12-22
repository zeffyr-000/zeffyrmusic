import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Params } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { describe, it, expect, beforeEach } from 'vitest';
import { getTranslocoTestingProviders } from '../../transloco-testing';
import catalog from '../playlist-cover.catalog.json';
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

  it('should list every cover of the catalogue, in square format by default', async () => {
    await create({});
    expect(component.format()).toBe('square');
    expect(component.size()).toBe(180);
    expect(fixture.nativeElement.querySelectorAll('app-playlist-cover')).toHaveLength(
      catalog.length
    );
  });

  it('should render a single cover at export size when an id is given', async () => {
    await create({ id: 'annees-80', format: 'share' });
    expect(component.exported()?.title).toBe('Années 80');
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
    expect(component.covers().map(cover => cover.title)).toContain('Christmas in Song');
  });
});
