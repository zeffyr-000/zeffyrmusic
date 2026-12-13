import type { MockedObject, Mock } from 'vitest';
import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { GoogleAnalyticsService } from 'ngx-google-analytics';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { submit } from '@angular/forms/signals';
import { PlaylistComponent } from './playlist.component';
import { environment } from 'src/environments/environment';
import { coverShareUrl } from '../playlist-cover/playlist-cover.utils';
import { InitService } from '../services/init.service';
import { PlayerService } from '../services/player.service';
import { UserLibraryService } from '../services/user-library.service';
import { FollowItem } from '../models/follow.model';
import { HttpClient } from '@angular/common/http';
import { UserVideo, Video } from '../models/video.model';
import { NO_ERRORS_SCHEMA, PLATFORM_ID, TemplateRef } from '@angular/core';
import { getTranslocoTestingProviders } from '../transloco-testing';
import { TranslocoService } from '@jsverse/transloco';
import { Playlist } from '../models/playlist.model';
import { UserDataStore } from '../store/user-data/user-data.store';
import { UiStore } from '../store/ui/ui.store';
import { AuthStore } from '../store/auth/auth.store';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ReportAlbumModalComponent } from './report-album-modal/report-album-modal.component';
import { ExportPlaylistModalComponent } from '../directives/export-playlist-modal/export-playlist-modal.component';
import type { CdkDragDrop } from '@angular/cdk/drag-drop';
import { provideHttpTesting } from '../testing/http-testing';
import {
  createGoogleAnalyticsServiceMock,
  createInitServiceMock,
  createNgbModalMock,
  createPlayerServiceMock,
  createUserLibraryServiceMock,
} from '../testing/mock-factories';
import { createMockVideo, createMockVideos } from '../testing/fixtures';

const mockPlaylistData = {
  id_playlist: '1',
  title: 'title',
  description: 'description',
  est_suivi: false,
  id_top: '1',
  img_big: 'img_big',
  liste_video: ['1', '2', '3'],
  str_index: [1, 2, 3],
  tab_video: [
    {
      id_video: '1',
      title: 'title',
      artist: 'artist',
      id_artist: '1',
      img: 'img',
      duration: 'duration',
    },
  ],
  est_prive: undefined as unknown as boolean,
  titre: 'titre',
  artiste: 'artiste',
  id_artiste: '1',
};

/** Response of json/explore/:identifiant (no description nor image) */
const mockThematiqueData = {
  title: 'Années 80',
  id_playlist: '80608',
  id_perso: '0',
  est_suivi: false,
  liste_video: ['k1'],
  str_index: [0],
  tab_video: [createMockVideo({ id_playlist: '80608' })],
  playlist_thematique: {
    identifiant: 'annees-80',
    id_playlist: 80608,
    famille: 'epoques',
    titre: { fr: 'Années 80', en: 'The ’80s' },
    accroche: { fr: 'Synthés et refrains géants', en: 'Synths and giant choruses' },
    tags: ['annees-80'],
    actualisation: 'rotation',
    affichage: { debut: '', fin: '' },
    artiste: '',
    pictogramme: 'radiocassette',
    ton: 2,
    artistes: ['Kim Carnes', 'Los Lobos'],
    nb_titres: 1,
    remplace: [23],
    date_maj: 1795729109,
  },
} as unknown as Playlist;

interface PlaylistTestMocks {
  activatedRouteMock: MockedObject<ActivatedRoute>;
  metaServiceMock: { updateTag: Mock; removeTag: Mock };
  initServiceMock: MockedObject<InitService>;
  playerServiceMock: MockedObject<PlayerService>;
  userLibraryServiceMock: MockedObject<UserLibraryService>;
}

async function configurePlaylistTestBed(
  platformId: 'browser' | 'server',
  urlPath: string
): Promise<PlaylistTestMocks> {
  const metaServiceMock = { updateTag: vi.fn(), removeTag: vi.fn() };
  const initServiceMock = createInitServiceMock();
  const playerServiceMock = createPlayerServiceMock();
  const userLibraryServiceMock = createUserLibraryServiceMock();
  userLibraryServiceMock.toggleFollow.mockReturnValue(of({ success: true, isFollowing: true }));
  userLibraryServiceMock.removeVideoFromPlaylist.mockReturnValue(of(true));
  userLibraryServiceMock.reorderPlaylistTracks.mockReturnValue(of(true));
  userLibraryServiceMock.reorderLikes.mockReturnValue(of(true));
  userLibraryServiceMock.isLiked.mockReturnValue(false);
  userLibraryServiceMock.addLike.mockReturnValue(of(true));
  userLibraryServiceMock.removeLike.mockReturnValue(of(true));
  userLibraryServiceMock.renameTrack.mockReturnValue(
    of({ success: true, titre: 'T', artiste: 'A', artists: [] })
  );
  const activatedRouteMock = {
    snapshot: {
      paramMap: { get: () => '1' },
      url: [{ path: urlPath }],
    },
    params: new BehaviorSubject({ id: '1' }),
  } as unknown as MockedObject<ActivatedRoute>;

  await TestBed.configureTestingModule({
    schemas: [NO_ERRORS_SCHEMA],
    imports: [PlaylistComponent],
    providers: [
      getTranslocoTestingProviders(),
      { provide: PLATFORM_ID, useValue: platformId },
      { provide: ActivatedRoute, useValue: activatedRouteMock },
      { provide: GoogleAnalyticsService, useValue: createGoogleAnalyticsServiceMock() },
      { provide: InitService, useValue: initServiceMock },
      { provide: PlayerService, useValue: playerServiceMock },
      { provide: UserLibraryService, useValue: userLibraryServiceMock },
      { provide: Meta, useValue: metaServiceMock },
      { provide: NgbModal, useValue: createNgbModalMock() },
      ...provideHttpTesting(),
    ],
  }).compileComponents();

  TestBed.inject(TranslocoService).setDefaultLang('en');

  return {
    activatedRouteMock,
    metaServiceMock,
    initServiceMock,
    playerServiceMock,
    userLibraryServiceMock,
  };
}

function expectOgMetaTags(metaServiceSpy: Mock): void {
  for (const property of ['og:title', 'og:description', 'og:image', 'og:url']) {
    expect(metaServiceSpy).toHaveBeenCalledWith(expect.objectContaining({ property }));
  }
}

describe('PlaylistComponent', () => {
  let component: PlaylistComponent;
  let fixture: ComponentFixture<PlaylistComponent>;
  let titleService: Title;
  let translocoService: TranslocoService;
  let googleAnalyticsService: GoogleAnalyticsService;
  let playerService: PlayerService;
  let metaService: Meta;
  let activatedRouteMock: MockedObject<ActivatedRoute>;
  let userLibraryServiceMock: MockedObject<UserLibraryService>;

  beforeEach(async () => {
    ({ activatedRouteMock, userLibraryServiceMock } = await configurePlaylistTestBed(
      'browser',
      'top'
    ));
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PlaylistComponent);
    component = fixture.componentInstance;
    titleService = TestBed.inject(Title);
    translocoService = TestBed.inject(TranslocoService);
    googleAnalyticsService = TestBed.inject(GoogleAnalyticsService);
    playerService = TestBed.inject(PlayerService);
    metaService = TestBed.inject(Meta);
    fixture.detectChanges();
  });

  it('should compute isFollower based on userDataStore.follows()', () => {
    const userDataStore = TestBed.inject(UserDataStore);
    const fixture = TestBed.createComponent(PlaylistComponent);
    const component = fixture.componentInstance;

    component.idPlaylist.set('1');
    userDataStore.setFollows([{ id_playlist: '1', titre: 'titre' }] as FollowItem[]);

    fixture.detectChanges();

    expect(component.isFollower()).toBe(true);

    // Reset
    userDataStore.reset();
  });

  it('should return false for isFollower when playlist not followed', () => {
    const userDataStore = TestBed.inject(UserDataStore);
    const fixture = TestBed.createComponent(PlaylistComponent);
    const component = fixture.componentInstance;

    component.idPlaylist.set('1');
    userDataStore.setFollows([{ id_playlist: '2', titre: 'autre' }] as FollowItem[]);

    fixture.detectChanges();

    expect(component.isFollower()).toBe(false);

    // Reset
    userDataStore.reset();
  });

  it('should call loadLike when url path is "like"', () => {
    const loadLikeSpy = vi.spyOn(component, 'loadLike');
    activatedRouteMock.snapshot.url[0].path = 'like';
    component.initLoad();
    expect(loadLikeSpy).toHaveBeenCalled();
  });

  it('should call loadPlaylist with correct url when url path is not "like"', () => {
    const loadPlaylistSpy = vi.spyOn(component, 'loadPlaylist');
    component.idPlaylist.set(null);

    // Mock ActivatedRoute
    const activatedRoute = fixture.debugElement.injector.get(ActivatedRoute);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    activatedRoute.snapshot.url = [{ path: 'top' }] as any;
    activatedRoute.snapshot.paramMap.get = value => (value === 'id_playlist' ? null : '1');

    fixture.detectChanges(); // Initialise le composant

    component.initLoad();
    expect(loadPlaylistSpy).toHaveBeenCalledWith(environment.URL_SERVER + 'json/top/1');
  });

  it('should call loadPlaylist with correct url when url path is playlist', () => {
    const loadPlaylistSpy = vi.spyOn(component, 'loadPlaylist');
    component.idPlaylist.set(null);

    // Mock ActivatedRoute
    const activatedRoute = fixture.debugElement.injector.get(ActivatedRoute);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    activatedRoute.snapshot.url = [{ path: 'playlist' }] as any;
    activatedRoute.snapshot.paramMap.get = () => null;

    fixture.detectChanges(); // Initialise le composant

    component.initLoad();
    expect(loadPlaylistSpy).toHaveBeenCalledWith('');
  });

  it('should return false for isFollower when idPlaylist is null', () => {
    const fixture = TestBed.createComponent(PlaylistComponent);
    const component = fixture.componentInstance;

    component.idPlaylist.set(null);

    fixture.detectChanges();

    expect(component.isFollower()).toBe(false);
  });

  it('should call httpClient.get with the correct url and update properties when loadPlaylist is called', () => {
    const httpClient = TestBed.inject(HttpClient);
    const httpClientSpy = vi.spyOn(httpClient, 'get').mockReturnValue(of(mockPlaylistData));
    const googleAnalyticsServiceSpy = vi.spyOn(googleAnalyticsService, 'pageView');
    const url = environment.URL_SERVER + 'json/playlist/1';

    // Mock ActivatedRoute
    const activatedRoute = fixture.debugElement.injector.get(ActivatedRoute);

    component.loadPlaylist(url);

    expect(httpClientSpy).toHaveBeenCalledWith(url);
    expect(component.isPrivate()).toBe(false);
    expect(component.idPlaylist()).toEqual(mockPlaylistData.id_playlist);
    // Check other properties in the same way
    //expect(titleServiceSpy).toHaveBeenCalledWith(mockPlaylistData.title + ' - Zeffyr Music');
    expect(metaService.updateTag).toHaveBeenCalled();
    expect(googleAnalyticsServiceSpy).toHaveBeenCalledWith(
      '/' + activatedRoute.snapshot.url.join('/'),
      expect.any(String)
    );
  });

  it('private', () => {
    const mockPlaylistDataPrivate = { ...mockPlaylistData, est_prive: true };

    const httpClient = TestBed.inject(HttpClient);
    const httpClientSpy = vi.spyOn(httpClient, 'get').mockReturnValue(of(mockPlaylistDataPrivate));
    const googleAnalyticsServiceSpy = vi.spyOn(googleAnalyticsService, 'pageView');
    const url = environment.URL_SERVER + 'json/playlist/1';

    // Mock ActivatedRoute
    const activatedRoute = fixture.debugElement.injector.get(ActivatedRoute);

    component.loadPlaylist(url);

    expect(httpClientSpy).toHaveBeenCalledWith(url);
    expect(component.isPrivate()).toBe(true);
    // Check other properties in the same way
    expect(googleAnalyticsServiceSpy).toHaveBeenCalledWith(
      '/' + activatedRoute.snapshot.url.join('/'),
      expect.any(String)
    );
  });

  it('share title', () => {
    const mockPlaylistDataTitle = { ...mockPlaylistData, titre: undefined as unknown as string };

    const httpClient = TestBed.inject(HttpClient);
    const httpClientSpy = vi.spyOn(httpClient, 'get').mockReturnValue(of(mockPlaylistDataTitle));
    const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
    const googleAnalyticsServiceSpy = vi.spyOn(googleAnalyticsService, 'pageView');
    const url = environment.URL_SERVER + 'json/playlist/1';

    // Mock ActivatedRoute
    const activatedRoute = fixture.debugElement.injector.get(ActivatedRoute);

    component.loadPlaylist(url);

    expect(httpClientSpy).toHaveBeenCalledWith(url);
    expect(component.isPrivate()).toBe(false);
    expect(component.idPlaylist()).toEqual(mockPlaylistData.id_playlist);
    // Check other properties in the same way
    expect(titleServiceSpy).toHaveBeenCalledWith(
      'title - The Must-Haves of the Moment | Zeffyr Music'
    );
    //expect(metaService.updateTag).toHaveBeenCalledWith({ property: 'og:description', content: 'description_partage_playlist' });
    expect(googleAnalyticsServiceSpy).toHaveBeenCalledWith(
      '/' + activatedRoute.snapshot.url.join('/'),
      expect.any(String)
    );
  });

  it('should stop loading without throwing when the playlist request fails', () => {
    const httpClient = TestBed.inject(HttpClient);
    vi.spyOn(httpClient, 'get').mockReturnValue(throwError(() => new Error('403 Forbidden')));
    component.isLoading.set(true);

    expect(() => component.loadPlaylist(environment.URL_SERVER + 'json/playlist/1')).not.toThrow();

    expect(component.isLoading()).toBe(false);
    expect(component.isPrivate()).toBe(false);
  });

  it('should clear the previous playlist and flag it unavailable when a route load fails', () => {
    const httpClient = TestBed.inject(HttpClient);
    vi.spyOn(httpClient, 'get').mockReturnValue(throwError(() => new Error('404 Not Found')));
    const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
    component.title.set('Previous playlist');
    component.playlist.set([{ key: 'abc' } as Video]);

    component.loadPlaylist(environment.URL_SERVER + 'json/playlist/2');

    expect(component.isUnavailable()).toBe(true);
    expect(component.title()).toBe('');
    expect(component.playlist()).toEqual([]);
    expect(component.isLoading()).toBe(false);
    expect(titleServiceSpy).toHaveBeenCalledWith(
      translocoService.translate('playlist_not_available') + ' - Zeffyr Music'
    );
    expect(metaService.updateTag).toHaveBeenCalledWith({ property: 'og:title', content: '' });
    expect(metaService.updateTag).toHaveBeenCalledWith({ property: 'og:image', content: '' });
    expect(metaService.updateTag).toHaveBeenCalledWith({
      property: 'og:url',
      content: document.location.href,
    });
  });

  it('should keep the rendered playlist when an in-place refresh fails', () => {
    const httpClient = TestBed.inject(HttpClient);
    vi.spyOn(httpClient, 'get').mockReturnValue(throwError(() => new Error('500 Server Error')));
    component.idPlaylist.set('1');
    component.title.set('Current playlist');
    component.isLoading.set(true);

    component.loadPlaylist('');

    expect(component.isUnavailable()).toBe(false);
    expect(component.title()).toBe('Current playlist');
    expect(component.isLoading()).toBe(false);
  });

  it('should clear the unavailable flag once a playlist loads successfully', () => {
    const httpClient = TestBed.inject(HttpClient);
    vi.spyOn(httpClient, 'get').mockReturnValue(of(mockPlaylistData));
    component.isUnavailable.set(true);

    component.loadPlaylist(environment.URL_SERVER + 'json/playlist/1');

    expect(component.isUnavailable()).toBe(false);
  });

  it('url empty', () => {
    const httpClient = TestBed.inject(HttpClient);
    const httpClientSpy = vi.spyOn(httpClient, 'get').mockReturnValue(of(mockPlaylistData));
    const url = '';
    component.idPlaylist.set('1');

    component.loadPlaylist(url);

    expect(httpClientSpy).toHaveBeenCalledWith(environment.URL_SERVER + 'json/playlist/1');
  });

  it('no description', () => {
    const httpClient = TestBed.inject(HttpClient);
    const httpClientSpy = vi
      .spyOn(httpClient, 'get')
      .mockReturnValue(of({ ...mockPlaylistData, description: undefined }));
    const url = environment.URL_SERVER + 'json/playlist/1';
    component.idPlaylist.set('1');

    component.loadPlaylist(url);

    expect(httpClientSpy).toHaveBeenCalledWith(environment.URL_SERVER + 'json/playlist/1');
    expect(component.description()).toEqual('');
  });

  it('should initialize properties and call services with correct arguments when loadLike is called', () => {
    const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
    const googleAnalyticsServiceSpy = vi.spyOn(googleAnalyticsService, 'pageView');

    // Mock ActivatedRoute
    const activatedRoute = fixture.debugElement.injector.get(ActivatedRoute);

    component.loadLike();

    expect(component.isPrivate()).toBe(false);
    expect(component.idPlaylist()).toEqual('');
    expect(component.isLikePage()).toBe(true);
    // The likedVideosEffect will load liked videos automatically
    expect(titleServiceSpy).toHaveBeenCalledWith(
      translocoService.translate('mes_likes') + ' - Zeffyr Music'
    );
    expect(metaService.updateTag).toHaveBeenCalled();
    expect(googleAnalyticsServiceSpy).toHaveBeenCalledWith(
      '/' + activatedRoute.snapshot.url.join('/'),
      expect.any(String)
    );
  });

  it('should set isLikePage to true when loadLike is called', () => {
    component.loadLike();
    fixture.detectChanges();

    expect(component.isLikePage()).toBe(true);
    expect(component.idPlaylist()).toEqual('');
  });

  it('should clear imgBig when loadLike is called', () => {
    component.loadLike();
    fixture.detectChanges();

    // imgBig is computed — falls back to default.jpg when no custom image is set
    expect(component.hasCustomImg()).toBe(false);
    expect(component.imgBig()).toContain('default.jpg');
  });

  it('should display likes-cover with favorite icon on like page', () => {
    const userDataStore = TestBed.inject(UserDataStore);
    try {
      userDataStore.setLikedVideos([
        {
          id: '1',
          key: 'K1',
          titre: 'T1',
          duree: '100',
          artiste: 'A1',
          artists: [{ id_artist: '1', label: 'A1' }],
        } as UserVideo,
      ]);
      component.loadLike();
      fixture.detectChanges();

      const likesCover = fixture.nativeElement.querySelector('#likes-cover');
      const playlistImage = fixture.nativeElement.querySelector('#playlist-image');

      expect(likesCover).toBeTruthy();
      expect(likesCover.querySelector('.material-icons').textContent.trim()).toBe('favorite');
      expect(playlistImage).toBeNull();
    } finally {
      userDataStore.reset();
    }
  });

  it('should display playlist-image instead of likes-cover for normal playlists', () => {
    const httpMock = TestBed.inject(HttpTestingController);
    const testUrl = `${environment.URL_SERVER}json/playlist/1`;

    // Flush the pending request triggered by beforeEach (params subscription -> initLoad)
    httpMock.expectOne(testUrl).flush(mockPlaylistData);

    component.loadPlaylist(testUrl);
    httpMock.expectOne(testUrl).flush({
      ...mockPlaylistData,
      img_big: 'https://example.com/image.jpg',
    });
    fixture.detectChanges();

    const likesCover = fixture.nativeElement.querySelector('#likes-cover');
    const playlistImage = fixture.nativeElement.querySelector('#playlist-image');

    expect(likesCover).toBeNull();
    expect(playlistImage).toBeTruthy();
    httpMock.verify();
  });

  it('should populate playlist from likedVideos when loadLike is called', () => {
    const userDataStore = TestBed.inject(UserDataStore);
    const mockListLikeVideo = [
      {
        id: '1',
        key: 'XXX1',
        titre: 'Titre 1',
        duree: '100',
        artiste: 'Artist 1',
        artists: [{ id_artist: '1', label: 'Artist 1' }],
      },
      {
        id: '2',
        key: 'XXX2',
        titre: 'Titre 2',
        duree: '200',
        artiste: 'Artist 2',
        artists: [{ id_artist: '2', label: 'Artist 2' }],
      },
    ] as UserVideo[];

    // Set liked videos BEFORE calling loadLike
    userDataStore.setLikedVideos(mockListLikeVideo);

    // Then call loadLike - it should load from the store
    component.loadLike();
    fixture.detectChanges();

    expect(component.isLikePage()).toBe(true);
    expect(component.playlist()).toHaveLength(2);
    expect(component.playlist()[0].artists[0].label).toEqual('Artist 1');

    // Reset
    userDataStore.reset();
  });

  it('should call userLibraryService.toggleFollow with correct arguments when switchFollow is called', () => {
    const httpMock = TestBed.inject(HttpTestingController);
    const testUrl = `${environment.URL_SERVER}json/playlist/1`;

    // Flush the pending request triggered by beforeEach (params subscription -> initLoad)
    httpMock.expectOne(testUrl).flush(mockPlaylistData);

    component.loadPlaylist(testUrl);
    httpMock.expectOne(testUrl).flush({
      ...mockPlaylistData,
      id_playlist: 'testId',
      titre: 'testTitle',
      artiste: 'testArtist',
      img_big: 'testImgBig',
    });

    component.switchFollow();

    expect(userLibraryServiceMock.toggleFollow).toHaveBeenCalledWith(
      'testId',
      'testTitle',
      'testArtist',
      'testImgBig',
      null
    );
    httpMock.verify();
  });

  it.each([
    ['with an explicit index', 0],
    ['without arguments (defaults to 0)', undefined],
  ])('should call playerService.runPlaylist %s', (_label, index) => {
    // Arrange
    const playlistData = [createMockVideo()];
    component.playlist.set(playlistData);
    component.idPlaylist.set('test-playlist-id');

    // Act
    if (index === undefined) {
      component.runPlaylist();
    } else {
      component.runPlaylist(index);
    }

    // Assert
    expect(playerService.runPlaylist).toHaveBeenCalledWith(
      playlistData,
      0,
      null,
      'test-playlist-id',
      null
    );
  });

  it('should call playerService.addInCurrentList with correct arguments when addInCurrentList is called', () => {
    const playlistData = [createMockVideo()];
    component.playlist.set(playlistData);

    component.addInCurrentList();

    expect(playerService.addInCurrentList).toHaveBeenCalledWith(playlistData, null, null);
  });

  it('should disable play and add-to-list buttons when playlist is empty', () => {
    component.isLoading.set(false);
    component.isPrivate.set(false);
    component.playlist.set([]);
    fixture.detectChanges();

    const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll(
      '.playlist-actions .btn-action'
    );
    const disabledButtons = Array.from(buttons).filter(btn => btn.disabled);

    expect(disabledButtons).toHaveLength(2);

    // Verify click handlers are not invoked on disabled buttons
    const spyRunPlaylist = vi.spyOn(playerService, 'runPlaylist');
    const spyAddInCurrentList = vi.spyOn(playerService, 'addInCurrentList');
    disabledButtons.forEach(btn => btn.click());

    expect(spyRunPlaylist).not.toHaveBeenCalled();
    expect(spyAddInCurrentList).not.toHaveBeenCalled();
  });

  it('should enable play and add-to-list buttons when playlist has items', () => {
    component.isLoading.set(false);
    component.isPrivate.set(false);
    component.playlist.set([createMockVideo()]);
    fixture.detectChanges();

    const playBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.playlist-actions .btn-primary.btn-action'
    );
    const addBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.playlist-actions .btn-action[disabled]'
    );

    expect(playBtn.disabled).toBe(false);
    expect(addBtn).toBeNull();
  });

  it('should call playerService.addVideoInPlaylist with correct arguments when addVideo is called', () => {
    component.addVideo('testKey', 'testArtist', 'testTitle', 100);

    expect(playerService.addVideoInPlaylist).toHaveBeenCalledWith(
      'testKey',
      'testArtist',
      'testTitle',
      100
    );
  });

  it('should call userLibraryService.removeVideoFromPlaylist and playerService.removeVideoFromQueue when removeVideo is called', () => {
    component.removeVideo('testIdVideo');

    expect(userLibraryServiceMock.removeVideoFromPlaylist).toHaveBeenCalledWith('testIdVideo');
    expect(playerService.removeVideoFromQueue).toHaveBeenCalledWith('testIdVideo');
  });

  it('should call playerService.addVideoAfterCurrentInList with correct arguments when addVideoAfterCurrentInList is called', () => {
    const videoData = createMockVideo();

    component.addVideoAfterCurrentInList(videoData);

    expect(playerService.addVideoAfterCurrentInList).toHaveBeenCalledWith(videoData);
  });

  it('should call playerService.addInCurrentList with correct arguments when addVideoInEndCurrentList is called', () => {
    const videoData = createMockVideo();

    component.addVideoInEndCurrentList(videoData);

    expect(playerService.addInCurrentList).toHaveBeenCalledWith([videoData], null, null);
  });

  it.each([
    ['with hours', ['120', '240', '3600'], '1 h 6 min'],
    ['without hours', ['120', '240'], '6 min'],
    ['empty playlist', [], ''],
  ])('should return correct duration from sumDurationPlaylist (%s)', (_label, durees, expected) => {
    // Arrange
    component.playlist.set(durees.map(duree => ({ duree }) as Video));

    // Act
    const result = component.sumDurationPlaylist();

    // Assert
    expect(result).toEqual(expected);
  });

  it('should pause the playlist', () => {
    component.pausePlaylist();
    expect(playerService.onPlayPause).toHaveBeenCalled();
  });

  it('should generate top description when id_top is defined', () => {
    const data: Playlist = {
      id_playlist: '1',
      id_perso: '1',
      description: 'description',
      est_suivi: false,
      id_top: '1',
      title: 'Top Title',
      img_big: 'img_big',
      liste_video: ['1', '2', '3'],
      str_index: [1, 2, 3],
      tab_video: [
        {
          id_video: '1',
          artiste: 'Artiste 1',
          artists: [],
          duree: '100',
          id_playlist: '1',
          key: 'XXX-XXX',
          ordre: '1',
          titre: 'Titre 1',
          titre_album: 'Titre album 1',
        },
      ],
    };
    expect(component.getMetaDescription(data)).toBe(
      'Discover "{title}", {description}. Enjoy {count, plural, =1 {one must-hear track} other {# must-hear tracks}}. Listen now!'
    );
  });

  it('should generate playlist description when neither id_top nor artiste and titre are defined', () => {
    const data: Playlist = {
      id_playlist: '1',
      id_perso: '1',
      description: 'description',
      est_suivi: false,
      title: 'Playlist Title',
      img_big: 'img_big',
      liste_video: ['1', '2', '3'],
      str_index: [1, 2, 3],
      tab_video: [
        {
          id_video: '1',
          artiste: 'Artiste 1',
          artists: [],
          duree: '100',
          id_playlist: '1',
          key: 'XXX-XXX',
          ordre: '1',
          titre: 'Titre 1',
          titre_album: 'Titre album 1',
        },
      ],
    };
    expect(component.getMetaDescription(data)).toBe(
      'Discover the playlist "{title}". Enjoy {count, plural, =1 {one carefully selected track} other {# carefully selected tracks}}. Listen now!'
    );
  });

  it('should display the default image when img_big is not defined', () => {
    const mockPlaylistDataImageDefault = {
      ...mockPlaylistData,
      img_big: undefined as unknown as string,
    };

    const httpClient = TestBed.inject(HttpClient);
    const httpClientSpy = vi
      .spyOn(httpClient, 'get')
      .mockReturnValue(of(mockPlaylistDataImageDefault));
    const url = environment.URL_SERVER + 'json/playlist/1';

    // Mock ActivatedRoute
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const activatedRoute = fixture.debugElement.injector.get(ActivatedRoute);

    component.loadPlaylist(url);

    expect(httpClientSpy).toHaveBeenCalledWith(url);
    expect(component.imgBig()).toBe('assets/img/default.jpg');
  });

  it('should assign title from data', () => {
    const data = { title: 'Test Title' } as Playlist;
    component.title.set(data.title);

    const title = component.getMetaTitle(data);

    expect(title).toBe('Test Title');
  });

  it('should return correct title for a top with decade', () => {
    const data: Playlist = {
      id_playlist: '1',
      id_top: '80s',
      title: '80s',
      decade: true,
    } as Playlist;

    const result = component.getMetaTitle(data);

    expect(result).toBe('80s - The Must-Haves of the decade | Zeffyr Music');
  });

  it('should return correct title for an album with artist', () => {
    const data: Playlist = {
      id_playlist: '1',
      titre: 'Thriller',
      artiste: 'Michael Jackson',
      year: 1982,
      tab_video: [
        { id_video: '1', titre: 'Billie Jean' },
        { id_video: '2', titre: 'Beat It' },
      ],
    } as Playlist;

    const result = component.getMetaTitle(data);

    expect(result).toContain('Thriller');
    expect(result).toContain('Michael Jackson');
  });

  it('should generate album metadata description with artist', () => {
    vi.spyOn(translocoService, 'translate').mockReturnValue(
      'Album "Thriller" by Michael Jackson from 1982 featuring 9 tracks'
    );

    const data: Playlist = {
      id_playlist: '1',
      titre: 'Thriller',
      artiste: 'Michael Jackson',
      year: 1982,
      tab_video: [
        { id_video: '1', titre: 'Billie Jean' },
        { id_video: '2', titre: 'Beat It' },
        { id_video: '3', titre: 'Wanna Be Startin' },
        { id_video: '4', titre: 'The Girl Is Mine' },
        { id_video: '5', titre: 'Thriller' },
        { id_video: '6', titre: 'Baby Be Mine' },
        { id_video: '7', titre: 'Human Nature' },
        { id_video: '8', titre: 'P.Y.T. (Pretty Young Thing)' },
        { id_video: '9', titre: 'The Lady in My Life' },
      ],
    } as Playlist;

    const result = component.getMetaDescription(data);

    expect(translocoService.translate).toHaveBeenCalledWith('description_album_artist', {
      title: 'Thriller',
      artist: 'Michael Jackson',
      year: 1982,
      count: 9,
    });

    expect(result).toBe('Album "Thriller" by Michael Jackson from 1982 featuring 9 tracks');
  });

  it('should generate album metadata description without artist', () => {
    vi.spyOn(translocoService, 'translate').mockReturnValue(
      'Discover the playlist "Now That\'s What I Call Music! 10". Enjoy 30 carefully selected tracks.'
    );

    const data: Playlist = {
      id_playlist: '2',
      titre: "Now That's What I Call Music! 10",
      artiste: undefined,
      year: 1987,
      tab_video: new Array(30).fill({ id_video: '1', titre: 'Track' }),
    } as Playlist;

    const result = component.getMetaDescription(data);

    expect(translocoService.translate).toHaveBeenCalledWith('description_playlist', {
      title: undefined,
      count: 30,
    });

    expect(result).toBe(
      'Discover the playlist "Now That\'s What I Call Music! 10". Enjoy 30 carefully selected tracks.'
    );
  });

  it('should adjust the duration of the current video in the playlist', () => {
    const videoKey = 'test-video-key';
    const initialDuration = '180';
    const newDuration = 240;

    component.playlist.set([
      createMockVideo({ id_video: '1', key: 'another-key', duree: initialDuration }),
      createMockVideo({ id_video: '2', key: videoKey, duree: initialDuration }),
      createMockVideo({ id_video: '3', key: 'yet-another-key', duree: initialDuration }),
    ]);

    // Mock queueStore.currentKey() to return videoKey
    vi.spyOn(component.queueStore, 'currentKey').mockReturnValue(videoKey);

    component.adjustPlaylistDuration(newDuration);

    expect(component.playlist()[0].duree).toBe(initialDuration);
    expect(component.playlist()[1].duree).toBe(newDuration.toString());
    expect(component.playlist()[2].duree).toBe(initialDuration);
  });

  it('should not modify playlist when current key does not match any video', () => {
    const initialDuration = '180';
    const newDuration = 240;

    component.playlist.set([
      createMockVideo({ id_video: '1', key: 'key1', duree: initialDuration }),
      createMockVideo({ id_video: '2', key: 'key2', duree: initialDuration }),
    ]);

    // Mock queueStore.currentKey() to return a non-existent key
    vi.spyOn(component.queueStore, 'currentKey').mockReturnValue('non-existent-key');

    component.adjustPlaylistDuration(newDuration);

    expect(component.playlist()[0].duree).toBe(initialDuration);
    expect(component.playlist()[1].duree).toBe(initialDuration);
  });

  describe('thematic playlist (/explore/:identifiant)', () => {
    function loadThematique(data: Playlist = mockThematiqueData): void {
      vi.spyOn(TestBed.inject(HttpClient), 'get').mockReturnValue(of(data));
      component.loadPlaylist(environment.URL_SERVER + 'json/explore/annees-80');
      fixture.detectChanges();
    }

    it('should load json/explore/:identifiant, open to search engines', () => {
      const loadPlaylistSpy = vi
        .spyOn(component, 'loadPlaylist')
        .mockImplementation(() => undefined);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      activatedRouteMock.snapshot.url = [{ path: 'explore' }] as any;
      activatedRouteMock.snapshot.paramMap.get = (key: string) =>
        key === 'identifiant' ? 'annees-80' : null;

      component.initLoad();

      expect(loadPlaylistSpy).toHaveBeenCalledWith(
        environment.URL_SERVER + 'json/explore/annees-80'
      );
      expect(metaService.updateTag).not.toHaveBeenCalledWith(
        expect.objectContaining({ name: 'robots' })
      );
    });

    it('should set noindex on an unavailable playlist only, until the next page', () => {
      loadThematique({ introuvable: true } as Playlist);
      expect(component.isUnavailable()).toBe(true);
      expect(metaService.updateTag).toHaveBeenCalledWith({ name: 'robots', content: 'noindex' });

      fixture.destroy();
      expect(metaService.removeTag).toHaveBeenCalledWith('name="robots"');
    });

    it('should be described as a MusicPlaylist', () => {
      loadThematique();
      expect(component.schemaType()).toBe('MusicPlaylist');
      expect(
        fixture.nativeElement.querySelector('#playlist-content')?.getAttribute('itemtype')
      ).toBe('http://schema.org/MusicPlaylist');
    });

    it('should not touch the robots tag of other playlists on destroy', () => {
      fixture.destroy();
      expect(metaService.removeTag).not.toHaveBeenCalled();
    });

    it('should show the catalogue texts in the active language', () => {
      const titleServiceSpy = vi.spyOn(titleService, 'setTitle');

      loadThematique();

      expect(component.thematique()?.identifiant).toBe('annees-80');
      expect(component.title()).toBe('The ’80s');
      expect(component.description()).toBe('Synths and giant choruses');
      expect(titleServiceSpy).toHaveBeenCalledWith('The ’80s - Playlist | Zeffyr Music');
      expect(metaService.updateTag).toHaveBeenCalledWith({
        name: 'description',
        content: 'Synths and giant choruses',
      });
    });

    it('should title the page in French without the update month', () => {
      const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
      translocoService.setActiveLang('fr');

      loadThematique();

      expect(titleServiceSpy).toHaveBeenCalledWith('Années 80 - Playlist | Zeffyr Music');
      expect(metaService.updateTag).toHaveBeenCalledWith({
        property: 'og:title',
        content: 'Années 80 - Playlist | Zeffyr Music',
      });
    });

    it('should name the artist of the month in the title', () => {
      const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
      translocoService.setActiveLang('fr');

      loadThematique({
        ...mockThematiqueData,
        playlist_thematique: {
          ...mockThematiqueData.playlist_thematique,
          identifiant: 'l-artiste-du-mois',
          titre: { fr: 'L’artiste du mois', en: 'Artist of the Month' },
          artiste: 'Jul',
        },
      });

      expect(titleServiceSpy).toHaveBeenCalledWith(
        'L’artiste du mois : Jul - Playlist | Zeffyr Music'
      );
    });

    it('should show the artists in the header', () => {
      loadThematique();

      const element: HTMLElement = fixture.nativeElement;
      expect(
        element.querySelector('[data-testid="playlist-thematique-artistes"]')?.textContent?.trim()
      ).toBe('With Kim Carnes, Los Lobos and more');
    });

    it('should not announce other artists beside the artist of the month', () => {
      loadThematique({
        ...mockThematiqueData,
        playlist_thematique: {
          ...mockThematiqueData.playlist_thematique,
          artiste: 'Jul',
          artistes: ['Jul'],
        },
      });
      expect(component.thematiqueArtistes()).toBe('');
      expect(component.thematiqueCover()).toMatchObject({ title: 'Jul' });
    });

    it('should tell a recent update only', () => {
      const updated = (daysAgo: number | null): Element | null => {
        const date_maj = daysAgo === null ? 0 : Math.floor(Date.now() / 1000) - daysAgo * 86400;
        loadThematique({
          ...mockThematiqueData,
          playlist_thematique: { ...mockThematiqueData.playlist_thematique, date_maj },
        });
        return fixture.nativeElement.querySelector('[data-testid="playlist-updated"]');
      };

      expect(updated(2)?.textContent).toContain('Recently updated');
      expect(updated(8)).toBeNull();
      expect(updated(null)).toBeNull();
    });

    it('should let a member follow it, with the fields of its cover', () => {
      TestBed.inject(AuthStore).login(
        { pseudo: 'user', idPerso: '42', mail: 'u@test.com', isAdmin: false },
        { darkModeEnabled: false, language: 'en' }
      );
      const toggleFollow = vi
        .spyOn(component['userLibraryService'], 'toggleFollow')
        .mockReturnValue(of({ success: true, isFollowing: true }));

      loadThematique();
      const follow = Array.from(
        fixture.nativeElement.querySelectorAll(
          '.playlist-actions .btn-action'
        ) as NodeListOf<HTMLElement>
      ).find(button => button.textContent?.includes(translocoService.translate('suivre')));
      follow?.click();

      expect(toggleFollow).toHaveBeenCalledWith(
        '80608',
        'The ’80s',
        '',
        expect.anything(),
        expect.objectContaining({ identifiant: 'annees-80', pictogramme: 'radiocassette' })
      );
    });

    it('should not let a member follow a top, replaced by the playlists of Explore', () => {
      TestBed.inject(AuthStore).login(
        { pseudo: 'user', idPerso: '42', mail: 'u@test.com', isAdmin: false },
        { darkModeEnabled: false, language: 'en' }
      );
      const followButtons = () =>
        Array.from(
          fixture.nativeElement.querySelectorAll(
            '.playlist-actions .btn-action'
          ) as NodeListOf<HTMLElement>
        ).filter(button => button.textContent?.includes(translocoService.translate('suivre')));

      loadThematique({ ...mockPlaylistData, id_perso: '0' });
      expect(followButtons()).toHaveLength(0);

      loadThematique({ ...mockPlaylistData, id_perso: '0', id_top: '' });
      expect(followButtons()).toHaveLength(1);
    });

    it('should describe itself with its tagline when shared', () => {
      const updateTag = vi.spyOn(component['metaService'], 'updateTag');
      loadThematique();
      expect(updateTag).toHaveBeenCalledWith({
        property: 'og:description',
        content: component.description(),
      });
    });

    it('should pass the identifiant to the player', () => {
      loadThematique();

      component.runPlaylist(1);
      component.addInCurrentList();

      expect(playerService.runPlaylist).toHaveBeenCalledWith(
        mockThematiqueData.tab_video,
        1,
        null,
        '80608',
        'annees-80'
      );
      expect(playerService.addInCurrentList).toHaveBeenCalledWith(
        mockThematiqueData.tab_video,
        null,
        'annees-80'
      );
    });

    it('should draw the cover in the header and share its exported image', () => {
      loadThematique();

      const element: HTMLElement = fixture.nativeElement;
      const cover = element.querySelector('[data-testid="playlist-cover"] app-playlist-cover');
      expect(cover?.querySelector('.cover-title')?.textContent?.trim()).toBe('The ’80s');
      expect(cover?.getAttribute('aria-hidden')).toBe('true');
      expect(element.querySelector('[data-testid="playlist-image"]')).toBeNull();
      expect(metaService.updateTag).toHaveBeenCalledWith({
        property: 'og:image',
        content: coverShareUrl('annees-80'),
      });
      expect(metaService.updateTag).toHaveBeenCalledWith({
        property: 'og:image:width',
        content: '1200',
      });
      expect(metaService.updateTag).toHaveBeenCalledWith({
        property: 'og:image:height',
        content: '630',
      });
      expect(metaService.updateTag).toHaveBeenCalledWith({
        name: 'twitter:card',
        content: 'summary_large_image',
      });
    });

    it('should drop the share image size of a thematic playlist on a regular one', () => {
      loadThematique();
      loadThematique(mockPlaylistData);

      expect(metaService.removeTag).toHaveBeenCalledWith("property='og:image:width'");
      expect(metaService.removeTag).toHaveBeenCalledWith("name='twitter:card'");
      expect(fixture.nativeElement.querySelector('[data-testid="playlist-cover"]')).toBeNull();
    });

    it('should flag an unknown playlist as unavailable', () => {
      component.playlist.set([createMockVideo()]);

      loadThematique({ introuvable: true } as Playlist);

      expect(component.isUnavailable()).toBe(true);
      expect(component.playlist()).toEqual([]);
      expect(component.thematique()).toBeNull();
    });
  });

  describe('openShareModal', () => {
    it('should open modal with correct options', () => {
      const modalService = TestBed.inject(NgbModal);
      const openSpy = vi.spyOn(modalService, 'open');
      const mockTemplate = {} as TemplateRef<unknown>;

      component.openShareModal(mockTemplate);

      expect(openSpy).toHaveBeenCalledWith(mockTemplate, {
        centered: true,
        size: 'md',
      });
    });
  });

  describe('openExportModal', () => {
    it('should open export modal with playlist data', () => {
      const modalService = TestBed.inject(NgbModal);
      const tracksSetter = vi.fn();
      const titleSetter = vi.fn();
      const openSpy = vi.spyOn(modalService, 'open').mockReturnValue({
        componentInstance: {
          tracks: { set: tracksSetter },
          playlistTitle: { set: titleSetter },
        },
      } as never);

      component.playlist.set([createMockVideo({ titre: 'Song', artiste: 'Artist', artists: [] })]);
      component.titre.set('My Playlist');

      component.openExportModal();

      expect(openSpy).toHaveBeenCalledWith(ExportPlaylistModalComponent, { size: 'lg' });
      expect(tracksSetter).toHaveBeenCalledWith(component.playlist());
      expect(titleSetter).toHaveBeenCalledWith('My Playlist');
    });
  });

  describe('renameTrackForm', () => {
    const video: Video = createMockVideo({
      id_video: 'v1',
      titre: 'Old Title',
      artiste: 'Old Artist',
      artists: [],
    });

    beforeEach(() => {
      component.playlist.set([video]);
      component.videoToRename.set(video);
      component.renameTrackModel.set({ titre: 'New Title', artiste: 'New Artist' });
    });

    it('should update playlist, dismiss modal and show success on successful rename', async () => {
      const uiStore = TestBed.inject(UiStore);
      const showSuccessSpy = vi.spyOn(uiStore, 'showSuccess').mockReturnValue('id');
      const dismissAllSpy = vi.spyOn(component['modalService'], 'dismissAll');
      userLibraryServiceMock.renameTrack.mockReturnValue(
        of({
          success: true,
          titre: 'New Title',
          artiste: 'New Artist',
          artists: [{ label: 'New Artist', id_artist: '' }],
        })
      );

      await submit(component.renameTrackForm);

      expect(userLibraryServiceMock.renameTrack).toHaveBeenCalledWith(
        'v1',
        'New Title',
        'New Artist'
      );
      expect(component.playlist()[0].titre).toBe('New Title');
      expect(component.playlist()[0].artiste).toBe('New Artist');
      expect(dismissAllSpy).toHaveBeenCalled();
      expect(showSuccessSpy).toHaveBeenCalled();
    });

    it('should show error notification when result.success is false', async () => {
      const uiStore = TestBed.inject(UiStore);
      const showErrorSpy = vi.spyOn(uiStore, 'showError').mockReturnValue('id');
      userLibraryServiceMock.renameTrack.mockReturnValue(
        of({ success: false, titre: '', artiste: '', artists: [] })
      );

      await submit(component.renameTrackForm);

      expect(showErrorSpy).toHaveBeenCalled();
    });

    it('should show error notification when renameTrack throws', async () => {
      const uiStore = TestBed.inject(UiStore);
      const showErrorSpy = vi.spyOn(uiStore, 'showError').mockReturnValue('id');
      userLibraryServiceMock.renameTrack.mockReturnValue(
        throwError(() => new Error('Network error'))
      );

      await submit(component.renameTrackForm);

      expect(showErrorSpy).toHaveBeenCalled();
    });

    it('should block submission and mark form invalid when titre exceeds 80 characters', async () => {
      component.renameTrackModel.set({ titre: 'A'.repeat(81), artiste: 'Artist' });

      await submit(component.renameTrackForm);

      expect(userLibraryServiceMock.renameTrack).not.toHaveBeenCalled();
      expect(component.renameTrackForm().invalid()).toBe(true);
    });
  });

  describe('openRenameModal', () => {
    it('should set videoToRename and renameTrackModel, then open modal', () => {
      const modalService = TestBed.inject(NgbModal);
      const openSpy = vi.spyOn(modalService, 'open');
      const mockTemplate = {} as TemplateRef<unknown>;
      const video: Video = createMockVideo({
        id_video: 'v1',
        titre: 'Old Title',
        artiste: 'Old Artist',
        artists: [],
      });

      component.openRenameModal(video, mockTemplate);

      expect(component.videoToRename()).toEqual(video);
      expect(component.renameTrackModel()).toEqual({ titre: 'Old Title', artiste: 'Old Artist' });
      expect(openSpy).toHaveBeenCalledWith(mockTemplate, { centered: true, size: 'md' });
    });
  });

  describe('openDeleteModal', () => {
    it('should set videoToDelete and open modal', () => {
      const modalService = TestBed.inject(NgbModal);
      const openSpy = vi.spyOn(modalService, 'open');
      const mockTemplate = {} as TemplateRef<unknown>;
      const video: Video = createMockVideo({ artists: [] });

      component.openDeleteModal(video, mockTemplate);

      expect(component.videoToDelete()).toEqual(video);
      expect(openSpy).toHaveBeenCalledWith(mockTemplate, { centered: true, size: 'md' });
    });
  });

  describe('canRenameTrack', () => {
    let authStore: InstanceType<typeof AuthStore>;

    beforeEach(() => {
      authStore = TestBed.inject(AuthStore);
      authStore.logout();
      component.idPersoOwner.set('');
    });

    it('should be false when user is not authenticated', () => {
      expect(component.canRenameTrack()).toBe(false);
    });

    it('should be false when user is authenticated but not owner and not admin', () => {
      authStore.login(
        { pseudo: 'user', idPerso: 'other-id', mail: 'u@test.com', isAdmin: false },
        { darkModeEnabled: false, language: 'fr' }
      );
      component.idPersoOwner.set('owner-id');

      expect(component.canRenameTrack()).toBe(false);
    });

    it('should be true when user is the owner', () => {
      authStore.login(
        { pseudo: 'user', idPerso: 'my-id', mail: 'u@test.com', isAdmin: false },
        { darkModeEnabled: false, language: 'fr' }
      );
      component.idPersoOwner.set('my-id');

      expect(component.canRenameTrack()).toBe(true);
    });

    it('should be true when user is admin but not owner', () => {
      authStore.login(
        { pseudo: 'admin', idPerso: 'admin-id', mail: 'admin@test.com', isAdmin: true },
        { darkModeEnabled: false, language: 'fr' }
      );
      component.idPersoOwner.set('owner-id');

      expect(component.canRenameTrack()).toBe(true);
    });
  });

  describe('openReportModal', () => {
    it('should open the report modal and pass the playlist id', () => {
      const modalService = TestBed.inject(NgbModal);
      const componentInstance: { idPlaylist?: string } = {};
      const openSpy = vi
        .spyOn(modalService, 'open')
        .mockReturnValue({ componentInstance } as never);
      component.idPlaylist.set('42');

      component.openReportModal();

      expect(openSpy).toHaveBeenCalledWith(ReportAlbumModalComponent, {
        centered: true,
        size: 'md',
      });
      expect(componentInstance.idPlaylist).toBe('42');
    });

    it('should not open the modal when there is no playlist id', () => {
      const modalService = TestBed.inject(NgbModal);
      const openSpy = vi.spyOn(modalService, 'open');
      component.idPlaylist.set(null);

      component.openReportModal();

      expect(openSpy).not.toHaveBeenCalled();
    });
  });

  describe('canReportAlbum / hasActionsMenu', () => {
    let authStore: InstanceType<typeof AuthStore>;

    /** Puts the component in the "catalogue album" state (see isAlbum) */
    const setUpAlbum = () => {
      component.isLikePage.set(false);
      component.idTopCharts.set(null);
      component.artist.set('Some Artist');
      component.idPersoOwner.set('0');
    };

    beforeEach(() => {
      authStore = TestBed.inject(AuthStore);
      authStore.logout();
      setUpAlbum();
    });

    const login = (isAdmin = false) =>
      authStore.login(
        { pseudo: 'user', idPerso: 'user-id', mail: 'u@test.com', isAdmin },
        { darkModeEnabled: false, language: 'fr' }
      );

    it('should allow reporting an album when authenticated', () => {
      login();

      expect(component.canReportAlbum()).toBe(true);
      expect(component.hasActionsMenu()).toBe(true);
    });

    it('should not allow reporting when not authenticated', () => {
      expect(component.canReportAlbum()).toBe(false);
    });

    it('should not allow reporting on the likes page', () => {
      login();
      component.isLikePage.set(true);

      expect(component.canReportAlbum()).toBe(false);
    });

    it('should not allow reporting on a top chart', () => {
      login();
      component.idTopCharts.set('1');

      expect(component.canReportAlbum()).toBe(false);
    });

    it('should not allow reporting on a user playlist', () => {
      login();
      component.idPersoOwner.set('5');

      expect(component.canReportAlbum()).toBe(false);
    });

    it('should hide the actions menu for an anonymous visitor on a top chart', () => {
      component.idTopCharts.set('1');

      expect(component.hasActionsMenu()).toBe(false);
    });

    it('should show the actions menu for an admin on an album', () => {
      login(true);

      expect(component.hasActionsMenu()).toBe(true);
    });
  });
});

describe('PlaylistComponent (Server context)', () => {
  let component: PlaylistComponent;
  let fixture: ComponentFixture<PlaylistComponent>;
  let titleService: Title;
  let translocoService: TranslocoService;
  let googleAnalyticsService: GoogleAnalyticsService;
  let metaService: Meta;
  let userLibraryServiceMock: MockedObject<UserLibraryService>;

  beforeEach(async () => {
    ({ userLibraryServiceMock } = await configurePlaylistTestBed('server', 'like'));
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(PlaylistComponent);
    component = fixture.componentInstance;
    titleService = TestBed.inject(Title);
    translocoService = TestBed.inject(TranslocoService);
    googleAnalyticsService = TestBed.inject(GoogleAnalyticsService);
    metaService = TestBed.inject(Meta);
    fixture.detectChanges();
  });

  it('should set meta tags and title correctly when loadLike is called in server context', () => {
    const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
    const metaServiceSpy = metaService.updateTag as Mock;
    const googleAnalyticsServiceSpy = vi.spyOn(googleAnalyticsService, 'pageView');

    expect(TestBed.inject(PLATFORM_ID)).toBe('server');

    component.loadLike();

    expect(titleServiceSpy).toHaveBeenCalledWith(
      translocoService.translate('mes_likes') + ' - Zeffyr Music'
    );

    expectOgMetaTags(metaServiceSpy);

    expect(googleAnalyticsServiceSpy).not.toHaveBeenCalled();

    expect(component.isPrivate()).toBe(false);
    expect(component.idPlaylist()).toEqual('');
    expect(component.isLikePage()).toBe(true);
  });

  it('should clear SEO metadata but not set a canonical URL when a route load fails on the server', () => {
    const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
    const metaServiceSpy = metaService.updateTag as Mock;
    const httpClient = TestBed.inject(HttpClient);
    vi.spyOn(httpClient, 'get').mockReturnValue(throwError(() => new Error('404 Not Found')));
    metaServiceSpy.mockClear();

    component.loadPlaylist(environment.URL_SERVER + 'json/playlist/999');

    expect(component.isUnavailable()).toBe(true);
    expect(titleServiceSpy).toHaveBeenCalledWith(
      translocoService.translate('playlist_not_available') + ' - Zeffyr Music'
    );
    expect(metaServiceSpy).toHaveBeenCalledWith({ property: 'og:title', content: '' });
    expect(metaServiceSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ property: 'og:url' })
    );
  });

  it('should set meta tags and title correctly when loadPlaylist is called in server context', () => {
    const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
    const metaServiceSpy = metaService.updateTag as Mock;
    const googleAnalyticsServiceSpy = vi.spyOn(googleAnalyticsService, 'pageView');

    expect(TestBed.inject(PLATFORM_ID)).toBe('server');

    const httpClient = TestBed.inject(HttpClient);
    vi.spyOn(httpClient, 'get').mockReturnValue(
      of({ ...mockPlaylistData, titre: undefined as unknown as string })
    );

    component.loadPlaylist(environment.URL_SERVER + 'json/playlist/1');

    expect(titleServiceSpy).toHaveBeenCalledWith(
      'title - The Must-Haves of the Moment | Zeffyr Music'
    );

    expectOgMetaTags(metaServiceSpy);

    expect(googleAnalyticsServiceSpy).not.toHaveBeenCalled();

    expect(component.isPrivate()).toBe(false);
    expect(component.idPlaylist()).toEqual('1');
    expect(component.title()).toEqual('title');
    expect(component.description()).toEqual('description');
    expect(component.imgBig()).toEqual('img_big');
  });

  it('should set meta tags and title correctly when loadPlaylist is called in server context not id top', () => {
    const titleServiceSpy = vi.spyOn(titleService, 'setTitle');
    const metaServiceSpy = metaService.updateTag as Mock;
    const googleAnalyticsServiceSpy = vi.spyOn(googleAnalyticsService, 'pageView');

    expect(TestBed.inject(PLATFORM_ID)).toBe('server');

    const httpClient = TestBed.inject(HttpClient);
    vi.spyOn(httpClient, 'get').mockReturnValue(
      of({
        ...mockPlaylistData,
        id_top: undefined as unknown as string,
        titre: undefined as unknown as string,
      })
    );

    component.loadPlaylist(environment.URL_SERVER + 'json/playlist/1');

    expect(titleServiceSpy).toHaveBeenCalledWith('title');

    expectOgMetaTags(metaServiceSpy);

    expect(googleAnalyticsServiceSpy).not.toHaveBeenCalled();
  });

  it('should set the canonical URL of a thematic playlist in server context', () => {
    vi.spyOn(TestBed.inject(HttpClient), 'get').mockReturnValue(of(mockThematiqueData));

    component.loadPlaylist(environment.URL_SERVER + 'json/explore/annees-80');

    expect(metaService.updateTag).toHaveBeenCalledWith({
      property: 'og:url',
      content: `${environment.URL_BASE}explore/annees-80`,
    });
  });

  describe('onTrackDrop', () => {
    const mockVideos: Video[] = createMockVideos(3);

    it('should do nothing when previousIndex equals currentIndex', () => {
      component.playlist.set(mockVideos);
      component.idPlaylist.set('p1');

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const event = { previousIndex: 1, currentIndex: 1, container: { data: mockVideos } } as any;
      component.onTrackDrop(event);

      expect(userLibraryServiceMock.reorderPlaylistTracks).not.toHaveBeenCalled();
    });

    it('should reorder playlist tracks and call API', () => {
      component.playlist.set([...mockVideos]);
      component.idPlaylist.set('p1');
      component.isLikePage.set(false);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const event = { previousIndex: 0, currentIndex: 2, container: { data: mockVideos } } as any;
      component.onTrackDrop(event);

      expect(userLibraryServiceMock.reorderPlaylistTracks).toHaveBeenCalledWith(
        'p1',
        expect.any(Array)
      );
    });

    it('should rollback and show error on playlist reorder failure', () => {
      const uiStore = TestBed.inject(UiStore);
      const showErrorSpy = vi.spyOn(uiStore, 'showError').mockReturnValue('mock-id');
      userLibraryServiceMock.reorderPlaylistTracks.mockReturnValue(of(false));

      component.playlist.set([...mockVideos]);
      component.idPlaylist.set('p1');
      component.isLikePage.set(false);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const event = { previousIndex: 0, currentIndex: 2, container: { data: mockVideos } } as any;
      component.onTrackDrop(event);

      expect(showErrorSpy).toHaveBeenCalled();
      expect(component.playlist()[0].key).toBe('k1');
    });

    it('should not call API when idPlaylist is empty', () => {
      component.playlist.set([...mockVideos]);
      component.idPlaylist.set('');
      component.isLikePage.set(false);

      const event = {
        previousIndex: 0,
        currentIndex: 1,
        container: { data: mockVideos },
      } as CdkDragDrop<Video[]>;
      component.onTrackDrop(event);

      expect(userLibraryServiceMock.reorderPlaylistTracks).not.toHaveBeenCalled();
    });

    it('should reorder likes and call API on like page', () => {
      const userDataStore = TestBed.inject(UserDataStore);
      const mockLikes: UserVideo[] = [
        {
          id: '1',
          key: 'k1',
          titre: 'Song 1',
          duree: '180',
          artiste: 'A1',
          artists: [{ id_artist: '1', label: 'A1' }],
        },
        {
          id: '2',
          key: 'k2',
          titre: 'Song 2',
          duree: '200',
          artiste: 'A2',
          artists: [{ id_artist: '2', label: 'A2' }],
        },
      ];
      userDataStore.setLikedVideos(mockLikes);

      component.isLikePage.set(true);
      component.playlist.set(
        mockLikes.map(
          l =>
            ({
              ...l,
              id_video: l.id,
              artists: [{ label: l.artiste, id_artist: '' }],
            }) as unknown as Video
        )
      );

      const event = {
        previousIndex: 0,
        currentIndex: 1,
        container: { data: component.playlist() },
      } as CdkDragDrop<Video[]>;
      component.onTrackDrop(event);

      expect(userLibraryServiceMock.reorderLikes).toHaveBeenCalledWith(['k2', 'k1']);

      userDataStore.reset();
    });

    it('should rollback likes and show error on reorder failure', () => {
      const uiStore = TestBed.inject(UiStore);
      const userDataStore = TestBed.inject(UserDataStore);
      const showErrorSpy = vi.spyOn(uiStore, 'showError').mockReturnValue('mock-id');
      userLibraryServiceMock.reorderLikes.mockReturnValue(of(false));

      const mockLikes: UserVideo[] = [
        {
          id: '1',
          key: 'k1',
          titre: 'Song 1',
          duree: '180',
          artiste: 'A1',
          artists: [{ id_artist: '1', label: 'A1' }],
        },
        {
          id: '2',
          key: 'k2',
          titre: 'Song 2',
          duree: '200',
          artiste: 'A2',
          artists: [{ id_artist: '2', label: 'A2' }],
        },
      ];
      userDataStore.setLikedVideos(mockLikes);

      component.isLikePage.set(true);
      component.playlist.set(
        mockLikes.map(
          l =>
            ({
              ...l,
              id_video: l.id,
              artists: [{ label: l.artiste, id_artist: '' }],
            }) as unknown as Video
        )
      );

      const event = {
        previousIndex: 0,
        currentIndex: 1,
        container: { data: component.playlist() },
      } as CdkDragDrop<Video[]>;
      component.onTrackDrop(event);

      expect(showErrorSpy).toHaveBeenCalled();

      userDataStore.reset();
    });
  });
});
