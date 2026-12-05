import { describe, it, expect } from 'vitest';
import { environment } from 'src/environments/environment';
import { PICTOGRAMS } from './playlist-cover.pictograms';
import {
  COVER_FAMILIES,
  COVER_FAMILY_ORDER,
  coverBackground,
  coverLongestWord,
  coverMotif,
  coverTitleSize,
  coverTone,
  coverVisual,
  findPictogram,
  shapeClasses,
  stableHash,
  coverShareUrl,
  thematiqueCover,
  toPlaylistCoverData,
} from './playlist-cover.utils';

describe('playlist cover utils', () => {
  it('should keep the six families in the filters order', () => {
    expect(COVER_FAMILY_ORDER).toEqual([
      'genres',
      'eras',
      'moods',
      'activities',
      'moments',
      'artists',
    ]);
    expect(Object.keys(COVER_FAMILIES)).toHaveLength(6);
  });

  it('should ship the 93 validated pictograms, each drawable in 8 shapes or less', () => {
    const entries = Object.values(PICTOGRAMS);
    expect(entries).toHaveLength(93);
    for (const pictogram of entries) {
      expect(pictogram.shapes.length).toBeGreaterThan(0);
      expect(pictogram.shapes.length).toBeLessThanOrEqual(8);
    }
  });

  it('should use the tone given by the catalogue', () => {
    expect(coverTone('Années 80', 2)).toBe(2);
    expect(coverTone('Années 80', 0)).toBe(0);
  });

  it('should derive a stable tone when the catalogue gives none', () => {
    const tone = coverTone('Nouvelle playlist', null);
    expect([0, 1, 2]).toContain(tone);
    expect(coverTone('Nouvelle playlist', undefined)).toBe(tone);
    expect(stableHash('abc')).toBe(stableHash('abc'));
  });

  it('should pick the background among the family tones', () => {
    expect(coverBackground('moments', 0)).toBe('#9B1C2E');
    expect(coverBackground('genres', 2)).toBe('#275DA0');
  });

  it('should use the large title up to 14 characters', () => {
    expect(coverTitleSize('Dimanche matin')).toBe('large');
    expect(coverTitleSize('Noël en chansons')).toBe('medium');
    expect(coverTitleSize('  Disco  ')).toBe('large');
  });

  it('should measure the longest word of a title', () => {
    expect(coverLongestWord('Concentration')).toBe(13);
    expect(coverLongestWord('Les poids lourds du rap')).toBe(6);
    expect(coverLongestWord('')).toBe(1);
  });

  it('should find pictograms by key and ignore unknown keys', () => {
    expect(findPictogram('sapin')?.name).toBe('sapin');
    expect(findPictogram('unknown')).toBeNull();
    expect(findPictogram(null)).toBeNull();
    expect(findPictogram('')).toBeNull();
  });

  it('should prefer the photo, then the pictogram, then the motif', () => {
    expect(coverVisual({ pictogram: 'sapin', imageUrl: 'https://x/y.jpg' })).toBe('photo');
    expect(coverVisual({ pictogram: 'sapin', imageUrl: null })).toBe('pictogram');
    expect(coverVisual({ pictogram: 'unknown' })).toBe('motif');
  });

  it('should pick a stable motif', () => {
    expect(coverMotif('Nouvelle playlist')).toBe(coverMotif('Nouvelle playlist'));
  });

  it('should turn shape roles into paint classes', () => {
    expect(shapeClasses('accent')).toBe('fill-accent');
    expect(shapeClasses('none', 'deep')).toBe('fill-none stroke-deep');
    expect(shapeClasses('light', 'light')).toBe('fill-light stroke-light');
  });

  it('should map the API fields to the cover data', () => {
    expect(
      toPlaylistCoverData({
        titre: 'Années 80',
        famille: 'epoques',
        pictogramme: 'cassette',
        ton: 0,
      })
    ).toEqual({
      title: 'Années 80',
      family: 'eras',
      pictogram: 'cassette',
      tone: 0,
      imageUrl: null,
    });
  });

  it('should use the English title when the visitor reads in English', () => {
    const api = {
      titre: 'Noël en chansons',
      titre_en: 'Christmas in Song',
      famille: 'moments',
    } as const;
    expect(toPlaylistCoverData(api, 'en').title).toBe('Christmas in Song');
    expect(toPlaylistCoverData(api, 'fr').title).toBe('Noël en chansons');
    expect(toPlaylistCoverData({ titre: 'Zen', famille: 'humeurs' }, 'en').title).toBe('Zen');
  });

  it('should ignore an out-of-range tone from the API', () => {
    const data = toPlaylistCoverData({ titre: 'Zen', famille: 'humeurs', ton: 7 });
    expect(data.tone).toBeNull();
    expect(data.pictogram).toBeNull();
  });

  it('should draw a thematic playlist from json/explore in the active language', () => {
    const playlist = {
      titre: { fr: 'Années 80', en: 'The ’80s' },
      famille: 'epoques',
      pictogramme: 'radiocassette',
      ton: 2,
    };
    expect(thematiqueCover(playlist, 'en')).toEqual({
      title: 'The ’80s',
      family: 'eras',
      pictogram: 'radiocassette',
      tone: 2,
      imageUrl: null,
    });
    expect(thematiqueCover(playlist, 'fr').title).toBe('Années 80');
  });

  it('should point og:image to the share image of the playlist', () => {
    expect(coverShareUrl('annees-80')).toBe(
      `${environment.URL_BASE}assets/covers/share/annees-80.png`
    );
  });
});
