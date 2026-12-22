import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MySelectionComponent } from './my-selection.component';
import { UserLibraryService } from '../services/user-library.service';
import { TranslocoService } from '@jsverse/transloco';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { getTranslocoTestingProviders } from '../transloco-testing';
import { AuthGuard } from '../services/auth-guard.service';
import { NO_ERRORS_SCHEMA, PLATFORM_ID, TemplateRef } from '@angular/core';
import { UserDataStore } from '../store/user-data/user-data.store';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { UiStore } from '../store/ui/ui.store';
import type { MockedObject } from 'vitest';
import { createNgbActiveModalMock, createNgbModalMock } from '../testing/mock-factories';

describe('MySelectionComponent', () => {
  let component: MySelectionComponent;
  let fixture: ComponentFixture<MySelectionComponent>;
  let userLibraryServiceMock: {
    removeFollow: ReturnType<typeof vi.fn>;
  };
  let translocoService: TranslocoService;
  let userDataStore: InstanceType<typeof UserDataStore>;
  let modalServiceMock: MockedObject<NgbModal>;
  let uiStore: InstanceType<typeof UiStore>;
  let googleAnalyticsServiceMock: { pageView: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    userLibraryServiceMock = {
      removeFollow: vi.fn().mockReturnValue(of({ success: true, isFollowing: false })),
    };

    const authGuardMock = { canActivate: vi.fn() };
    modalServiceMock = createNgbModalMock();
    googleAnalyticsServiceMock = { pageView: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [MySelectionComponent],
      providers: [
        getTranslocoTestingProviders(),
        provideRouter([]),
        { provide: UserLibraryService, useValue: userLibraryServiceMock },
        { provide: AuthGuard, useValue: authGuardMock },
        { provide: NgbModal, useValue: modalServiceMock },
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: GoogleAnalyticsService, useValue: googleAnalyticsServiceMock },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    translocoService = TestBed.inject(TranslocoService);
    translocoService.setDefaultLang('en');
    userDataStore = TestBed.inject(UserDataStore);
    userDataStore.reset();
    uiStore = TestBed.inject(UiStore);
    vi.spyOn(uiStore, 'showSuccess').mockReturnValue('mock-id');
    vi.spyOn(uiStore, 'showError').mockReturnValue('mock-id');
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(MySelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should set the title on init', () => {
    component.ngOnInit();
    expect(component['titleService'].getTitle()).toBe('My lightbox - Zeffyr Music');
  });

  it('should draw the cover of a playlist of Explore and link to its page', () => {
    userDataStore.setFollows([
      {
        id_playlist: '80608',
        titre: 'Années 80',
        thematique: {
          identifiant: 'annees-80',
          famille: 'epoques',
          titre: { fr: 'Années 80', en: 'The ’80s' },
          accroche: { fr: '', en: '' },
          pictogramme: 'radiocassette',
          ton: 2,
          artiste: '',
        },
      },
      { id_playlist: '2', titre: 'Album', artiste: 'Artiste', url_image: 'b.jpg' },
    ]);
    fixture.detectChanges();

    const cards: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.media-card'));
    expect(cards.map(card => card.getAttribute('href'))).toEqual([
      '/explore/annees-80',
      '/playlist/2',
    ]);
    expect(cards.map(card => card.querySelector('app-playlist-cover') !== null)).toEqual([
      true,
      false,
    ]);
    // The name served by the API, in the active language, not the French one of the playlist row
    expect(cards.map(card => card.querySelector('.media-title')?.textContent?.trim())).toEqual([
      'The ’80s',
      'Album',
    ]);
  });

  it('should write on the cover only the artist of the month, which the card does not name', () => {
    const thematique = {
      identifiant: 'annees-80',
      famille: 'epoques',
      titre: { fr: 'Années 80', en: 'The ’80s' },
      accroche: { fr: '', en: '' },
      pictogramme: 'radiocassette',
      ton: 2,
      artiste: '',
    };
    userDataStore.setFollows([
      { id_playlist: '1', titre: 'Années 80', thematique },
      {
        id_playlist: '2',
        titre: 'L’artiste du mois',
        thematique: {
          ...thematique,
          identifiant: 'l-artiste-du-mois',
          titre: { fr: 'L’artiste du mois', en: 'Artist of the Month' },
          artiste: 'Jul',
        },
      },
    ]);
    fixture.detectChanges();

    const covers: HTMLElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('app-playlist-cover')
    );
    expect(covers.map(cover => cover.classList.contains('cover-untitled'))).toEqual([true, false]);
    expect(covers[1].querySelector('.cover-title')?.textContent).toBe('Jul');
  });

  it('should track pageView on init', () => {
    expect(googleAnalyticsServiceMock.pageView).toHaveBeenCalledWith(
      '/my-selection',
      expect.any(String)
    );
  });

  it('should get follows from userDataStore', () => {
    const followItems = [
      { id_playlist: '1', titre: 'Test Follow Item', artiste: '', url_image: '' },
    ];
    userDataStore.setFollows(followItems);
    expect(component.userDataStore.follows()).toEqual(followItems);
  });

  it('should call removeFollow on userLibraryService when onDeleteFollow is called', () => {
    const idPlaylist = '1';
    const activeModalMock = createNgbActiveModalMock();
    component['pendingDeleteId'].set(idPlaylist);
    component.onDeleteFollow(activeModalMock as NgbActiveModal);
    expect(userLibraryServiceMock.removeFollow).toHaveBeenCalledWith(idPlaylist);
    expect(activeModalMock.dismiss).toHaveBeenCalled();
  });

  it('should set pending signals and open modal on onConfirmDeleteFollow', () => {
    const templateRef = {} as TemplateRef<unknown>;
    component.onConfirmDeleteFollow('42', 'My Title', 'My Artist', templateRef);
    expect(component['pendingDeleteId']()).toBe('42');
    expect(component.pendingDeleteTitle()).toBe('My Title');
    expect(component.pendingDeleteArtist()).toBe('My Artist');
    expect(modalServiceMock.open).toHaveBeenCalledWith(templateRef, { size: 'lg' });
  });

  it('should show error toast when removeFollow fails', () => {
    userLibraryServiceMock.removeFollow.mockReturnValue(throwError(() => new Error('fail')));
    const activeModalMock = createNgbActiveModalMock();
    vi.spyOn(uiStore, 'showError');
    component['pendingDeleteId'].set('1');
    component.onDeleteFollow(activeModalMock as NgbActiveModal);
    expect(uiStore.showError).toHaveBeenCalled();
    expect(activeModalMock.dismiss).not.toHaveBeenCalled();
  });

  it('should translate title correctly on init', () => {
    vi.spyOn(translocoService, 'translate').mockReturnValue('Ma sélection');
    component.ngOnInit();
    expect(component['titleService'].getTitle()).toBe('Ma sélection - Zeffyr Music');
  });

  it('should handle empty follow list', () => {
    userDataStore.reset();
    expect(component.userDataStore.follows()).toEqual([]);
  });

  it('should handle multiple follow items', () => {
    const followItems = [
      { id_playlist: '1', titre: 'Test Follow Item 1', artiste: '', url_image: '' },
      { id_playlist: '2', titre: 'Test Follow Item 2', artiste: '', url_image: '' },
    ];
    userDataStore.setFollows(followItems);
    expect(component.userDataStore.follows()).toEqual(followItems);
  });
});
