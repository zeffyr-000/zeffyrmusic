import { PlaylistThematiqueCard } from '../models/playlist-thematique.model';
import { showcaseCard } from './playlist-showcase.utils';

const ARTIST_OF_THE_MONTH: PlaylistThematiqueCard = {
  identifiant: 'l-artiste-du-mois',
  famille: 'artistes',
  titre: { fr: 'L’artiste du mois', en: 'Artist of the Month' },
  accroche: { fr: 'Accroche', en: 'Tagline' },
  pictogramme: 'projecteur',
  ton: 0,
  artiste: 'Jul',
};

describe('showcaseCard', () => {
  it('should write the artist of the month on the cover, under the name of the playlist', () => {
    const card = showcaseCard(ARTIST_OF_THE_MONTH, 'fr');
    expect(card.cover).toMatchObject({ title: 'Jul', label: 'L’artiste du mois' });
    expect(card.title).toBe('L’artiste du mois\u00a0: Jul');
    expect(showcaseCard(ARTIST_OF_THE_MONTH, 'en').title).toBe('Artist of the Month: Jul');
  });

  it('should write the title of the other playlists on the cover', () => {
    const card = showcaseCard({ ...ARTIST_OF_THE_MONTH, artiste: '' }, 'en');
    expect(card.cover.title).toBe('Artist of the Month');
    expect(card.cover.label).toBeUndefined();
    expect(card.title).toBe('Artist of the Month');
  });
});
