import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { environment } from 'src/environments/environment';
import { COVER_ARTWORKS } from './playlist-cover.artworks';
import catalog from './playlist-cover.catalog.json';
import {
  coverArtwork,
  coverArtworkUrl,
  coverShareTitleSize,
  coverShareUrl,
  coverTitle,
  coverTitleSize,
  thematiqueCover,
} from './playlist-cover.utils';

describe('playlist cover utils', () => {
  it('should ship the colours, the drawing and the share image of every playlist', () => {
    const ids = catalog.map(row => row.id);
    expect(Object.keys(COVER_ARTWORKS).sort()).toEqual([...ids].sort());
    const missing = ids.filter(
      id =>
        !existsSync(`src/assets/covers/art/${id}.svg`) ||
        !existsSync(`src/assets/covers/share/${id}.png`)
    );
    expect(missing).toEqual([]);
  });

  it('should keep a readable title when the colours are missing', () => {
    expect(coverArtwork('unknown')).toMatchObject({ text: '#fff', shade: '#1c1c1c' });
  });

  it('should find the drawing by identifiant', () => {
    expect(coverArtworkUrl('disco')).toBe(`${environment.URL_ASSETS}assets/covers/art/disco.svg`);
  });

  it('should keep the punctuation with the word before it', () => {
    expect(coverTitle('Rap : le top')).toBe('Rap\u00a0: le top');
    expect(coverTitle('Enfin vendredi !')).toBe('Enfin vendredi\u00a0!');
    expect(coverTitle('Pop rock')).toBe('Pop rock');
  });

  it('should write short titles large and shrink the others to fit', () => {
    expect(coverTitleSize('Disco')).toBe(11.6);
    expect(coverTitleSize('Musiques de films')).toBeCloseTo(10.15, 2);
    expect(coverTitleSize('Les poids lourds du rap')).toBe(11.2);
    expect(coverTitleSize('Tubes sans lendemain')).toBeLessThanOrEqual(11.2);
  });

  it('should keep a decade on one line of the share format', () => {
    expect(coverShareTitleSize('Disco')).toBe(10);
    expect(coverShareTitleSize('Années 2000')).toBeCloseTo(7.51, 2);
    expect(coverShareTitleSize('Pop du moment')).toBe(10);
  });

  it('should draw a thematic playlist in the active language', () => {
    const playlist = {
      identifiant: 'annees-80',
      titre: { fr: 'Années 80', en: 'The ’80s' },
      artiste: '',
    };
    expect(thematiqueCover(playlist, 'en')).toEqual({ id: 'annees-80', title: 'The ’80s' });
    expect(thematiqueCover(playlist, 'fr')).toEqual({ id: 'annees-80', title: 'Années 80' });
  });

  it('should write the artist of the month in place of the title, which moves above', () => {
    const playlist = {
      identifiant: 'l-artiste-du-mois',
      titre: { fr: 'L’artiste du mois', en: 'Artist of the Month' },
      artiste: 'Jul',
    };
    expect(thematiqueCover(playlist, 'en')).toEqual({
      id: 'l-artiste-du-mois',
      title: 'Jul',
      label: 'Artist of the Month',
    });
  });

  it('should give the absolute URL of the share image', () => {
    expect(coverShareUrl('annees-80')).toBe(
      `${environment.URL_BASE}assets/covers/share/annees-80.png`
    );
  });
});
