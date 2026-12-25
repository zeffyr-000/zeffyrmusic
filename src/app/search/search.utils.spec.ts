import { SearchSection } from '../models/search.model';
import {
  createAlbumAnswer,
  createArtistAnswer,
  createMockVideo,
  createPlaylistAnswer,
  createSearchAlbum,
  createTrackAnswer,
} from '../testing/fixtures';
import {
  albumCard,
  answerView,
  artistCard,
  doubtTitle,
  sectionLink,
  sectionTitle,
  trackImage,
} from './search.utils';

describe('search.utils', () => {
  describe('answerView', () => {
    it('should show an artist with their photo, their page and their popular tracks', () => {
      const view = answerView(createArtistAnswer(), 'fr', false);

      expect(view).toMatchObject({
        type: 'artist',
        title: 'Queen',
        image: 'https://api.deezer.com/artist/412/image?size=big',
        round: true,
        details: [{ key: 'search_count_albums', params: { count: 32 } }],
        link: { commands: ['/artist', '5'] },
      });
      expect(view.side?.tracks.map(track => track.key)).toEqual(['k1', 'k2', 'k3', 'k4']);
    });

    it('should lead to the tracks of an artist without a page', () => {
      const answer = createArtistAnswer({
        id_artiste: null,
        id_artiste_deezer: null,
        nb_albums: 0,
        nb_morceaux: 11,
      });
      const view = answerView(answer, 'fr', false);

      expect(view.round).toBe(false);
      expect(view.image).toBe('https://img.youtube.com/vi/k1/mqdefault.jpg');
      expect(view.details).toEqual([{ key: 'search_count_tracks', params: { count: 11 } }]);
      expect(view.link).toMatchObject({ commands: [], queryParams: { type: 'tracks' } });
    });

    it('should prefer the album of an artist without a page to a video', () => {
      const answer = createArtistAnswer({ id_artiste: null, url_image: 'cover.jpg', nb_albums: 1 });

      expect(answerView(answer, 'fr', false)).toMatchObject({
        image: 'cover.jpg',
        details: [{ key: 'search_count_albums' }],
      });
    });

    it('should show a track with its album, then the other tracks of the artist', () => {
      const view = answerView(createTrackAnswer(), 'fr', false);

      expect(view.details).toEqual([
        { text: 'Michael Jackson' },
        { text: 'Thriller 25' },
        { text: '1982' },
      ]);
      expect(view.link?.commands).toEqual(['/playlist', '20']);
      expect(view.side?.offset).toBe(1);
      expect(view.side?.tracks.map(track => track.key)).toEqual(['k2', 'k3', 'k4', 'k5']);
    });

    it('should name the first artist of a duet above their other tracks', () => {
      const answer = createTrackAnswer({
        artiste: 'Lady Gaga, Bruno Mars',
        nom_fiche: 'Lady Gaga',
      });
      const view = answerView(answer, 'fr', false);

      expect(view.details[0]).toEqual({ text: 'Lady Gaga, Bruno Mars' });
      expect(view.side?.title.params).toEqual({ artist: 'Lady Gaga' });
    });

    it('should lead to the artist of a track in doubt, without a side list', () => {
      const view = answerView(createTrackAnswer(), 'fr', true);

      expect(view.details).toEqual([{ text: 'Michael Jackson' }, { text: '05:57' }]);
      expect(view.link?.commands).toEqual(['/artist', '7']);
      expect(view.side).toBeNull();
    });

    it('should show a track known by its video only', () => {
      const answer = createTrackAnswer({
        id_artiste: null,
        nom_fiche: null,
        id_playlist: null,
        titre_album: null,
        year_release: null,
        url_image: null,
        duree: '-1',
        morceaux: [createMockVideo()],
      });

      expect(answerView(answer, 'fr', false)).toMatchObject({
        details: [{ text: 'Michael Jackson' }],
        image: 'https://img.youtube.com/vi/k1/mqdefault.jpg',
        link: null,
        side: null,
      });
    });

    it('should show an album with its first tracks, numbered', () => {
      const view = answerView(createAlbumAnswer({ artiste: null }), 'fr', false);

      expect(view.details).toEqual([
        { text: '1982' },
        { key: 'search_count_titles', params: { count: 9 } },
      ]);
      expect(view).toMatchObject({ playlistId: '21', side: { numbered: true, offset: 0 } });
    });

    it('should draw the cover of a thematic playlist, in the active language', () => {
      const view = answerView(createPlaylistAnswer(), 'en', false);

      expect(view).toMatchObject({
        type: 'playlist',
        title: 'The 80s',
        details: [{ text: 'Tagline The 80s' }],
        image: '',
        cover: { id: 'annees-80' },
        link: { commands: ['/explore', 'annees-80'] },
        playlistId: '30',
        thematique: 'annees-80',
      });
      expect(view.side?.playlists).toHaveLength(1);
    });
  });

  describe('doubtTitle', () => {
    it('should only ask when there are two answers', () => {
      expect(doubtTitle([createTrackAnswer()])).toBeNull();
      expect(doubtTitle([createTrackAnswer(), createAlbumAnswer()])).toEqual({
        key: 'search_doubt',
        params: { first: 'track', second: 'album' },
      });
    });

    it('should not ask to choose between two playlists', () => {
      expect(doubtTitle([createPlaylistAnswer(), createPlaylistAnswer()])).toEqual({
        key: 'search_doubt_playlists',
      });
    });
  });

  describe('sections', () => {
    const albums: SearchSection = {
      cle: 'albums_artiste',
      artiste: 'Queen',
      id_artiste: '5',
      nombre: 32,
      albums: [createSearchAlbum()],
    };

    it('should name the albums of an artist after the answer', () => {
      expect(sectionTitle(albums, [createArtistAnswer()]).key).toBe('search_section_own_albums');
      expect(sectionTitle(albums, [createAlbumAnswer()]).key).toBe('search_section_other_albums');
      expect(sectionTitle(albums, [createTrackAnswer()])).toEqual({
        key: 'search_section_artist_albums',
        params: { artist: 'Queen', query: '' },
      });
      expect(sectionTitle(albums, [createArtistAnswer(), createAlbumAnswer()]).key).toBe(
        'search_section_artist_albums'
      );
    });

    it('should lead to the page of the artist for all their albums', () => {
      expect(sectionLink(albums)).toEqual({
        commands: ['/artist', '5'],
        label: { key: 'search_view_albums', params: { count: 32 } },
      });
      expect(sectionLink({ ...albums, id_artiste: null })).toBeNull();
    });

    it('should lead to the filter of a longer list', () => {
      const named: SearchSection = { ...albums, cle: 'albums_contenant', nombre: 17 };

      expect(sectionLink(named)?.queryParams).toEqual({ type: 'albums' });
      expect(sectionLink({ ...named, nombre: 1 })).toBeNull();
      expect(sectionLink({ cle: 'versions', morceaux: [], nombre: 9 })).toBeNull();
    });

    it('should lead to every playlist from the current ones', () => {
      expect(sectionLink({ cle: 'playlists_du_moment', playlists: [] })).toEqual({
        commands: ['/explore'],
        label: { key: 'show_all' },
      });
    });
  });

  it('should write the artist of an album only when asked', () => {
    expect(albumCard(createSearchAlbum(), true).detail).toBe('Queen · 1978');
    expect(albumCard(createSearchAlbum(), false)).toMatchObject({
      url: '/playlist/10',
      detail: '1978',
      round: false,
    });
    expect(
      artistCard({ id_artiste: '5', artiste: 'Queen', id_artiste_deezer: '412' })
    ).toMatchObject({ url: '/artist/5', title: 'Queen', round: true });
  });

  it('should show the video of a track without a cover', () => {
    expect(trackImage({ key: 'abc', url_image: 'cover.jpg' })).toBe('cover.jpg');
    expect(trackImage({ key: 'abc' })).toBe('https://img.youtube.com/vi/abc/mqdefault.jpg');
  });

  it('should leave the default image to an answer without a cover nor tracks', () => {
    const album = createAlbumAnswer({ url_image: null, morceaux: [] });

    expect(answerView(album, 'fr', false)).toMatchObject({ image: '', side: null });
  });
});
