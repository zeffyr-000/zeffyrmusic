import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { PLATFORM_ID, TransferState, makeStateKey } from '@angular/core';
import { PlaylistThematiqueService } from './playlist-thematique.service';
import { PlaylistsThematiques } from '../models/playlist-thematique.model';
import { provideHttpTesting } from '../testing/http-testing';

const KEY = makeStateKey<PlaylistsThematiques>('playlists-thematiques');

const DATA: PlaylistsThematiques = {
  playlists: [],
  tags: [],
  aussi: [],
};

function setup(platform: 'browser' | 'server') {
  TestBed.configureTestingModule({
    providers: [{ provide: PLATFORM_ID, useValue: platform }, ...provideHttpTesting()],
  });
  return {
    service: TestBed.inject(PlaylistThematiqueService),
    httpMock: TestBed.inject(HttpTestingController),
    transferState: TestBed.inject(TransferState),
  };
}

describe('PlaylistThematiqueService', () => {
  it('should fetch the playlists from the API', () => {
    const { service, httpMock } = setup('browser');
    let result: PlaylistsThematiques | undefined;

    service.getPlaylists().subscribe(data => (result = data));
    const req = httpMock.expectOne('/api/json/explore');
    req.flush(DATA);

    expect(req.request.method).toBe('GET');
    expect(result).toEqual(DATA);
    httpMock.verify();
  });

  it('should use and clear the server transfer state in the browser', () => {
    const { service, httpMock, transferState } = setup('browser');
    transferState.set(KEY, DATA);
    let result: PlaylistsThematiques | undefined;

    service.getPlaylists().subscribe(data => (result = data));

    httpMock.expectNone('/api/json/explore');
    expect(result).toEqual(DATA);
    expect(transferState.hasKey(KEY)).toBe(false);
  });

  it('should store the response in the transfer state on the server', () => {
    const { service, httpMock, transferState } = setup('server');

    service.getPlaylists().subscribe();
    httpMock.expectOne('/api/json/explore').flush(DATA);

    expect(transferState.get(KEY, null)).toEqual(DATA);
    httpMock.verify();
  });
});
