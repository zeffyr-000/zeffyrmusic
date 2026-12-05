import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { AuthGuard } from './services/auth-guard.service';
import { AdminGuard } from './services/admin-guard.service';
import { environment } from 'src/environments/environment';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'top', component: HomeComponent },
  { path: 'albums', component: HomeComponent },
  {
    path: 'playlist/:id_playlist',
    loadComponent: () => import('./playlist/playlist.component').then(m => m.PlaylistComponent),
  },
  {
    path: 'top/:id',
    loadComponent: () => import('./playlist/playlist.component').then(m => m.PlaylistComponent),
  },
  // Thematic playlists (API docs/playlists-thematiques.md): hidden while under construction,
  // no link from the site, noindex
  {
    path: 'explore',
    loadComponent: () => import('./explore/explore.component').then(m => m.ExploreComponent),
  },
  {
    path: 'explore/:identifiant',
    loadComponent: () => import('./playlist/playlist.component').then(m => m.PlaylistComponent),
  },
  {
    path: 'like',
    loadComponent: () => import('./playlist/playlist.component').then(m => m.PlaylistComponent),
    canActivate: [AuthGuard],
  },
  {
    path: 'artist/:id_artist',
    loadComponent: () => import('./artist/artist.component').then(m => m.ArtistComponent),
  },
  {
    path: 'search/:query',
    loadComponent: () => import('./search/search.component').then(m => m.SearchComponent),
  },
  {
    path: 'help/:page',
    loadComponent: () =>
      import('./help/help-page/help-page.component').then(m => m.HelpPageComponent),
  },
  {
    path: 'help',
    loadComponent: () => import('./help/help.component').then(m => m.HelpComponent),
  },
  {
    path: 'current',
    loadComponent: () => import('./current/current.component').then(m => m.CurrentComponent),
  },
  {
    path: 'settings',
    loadComponent: () => import('./settings/settings.component').then(m => m.SettingsComponent),
    canActivate: [AuthGuard],
  },
  {
    path: 'my-playlists',
    loadComponent: () =>
      import('./my-playlists/my-playlists.component').then(m => m.MyPlaylistsComponent),
    canActivate: [AuthGuard],
  },
  {
    path: 'my-selection',
    loadComponent: () =>
      import('./my-selection/my-selection.component').then(m => m.MySelectionComponent),
    canActivate: [AuthGuard],
  },
  {
    path: 'reset_pass/:id_perso/:key',
    loadComponent: () =>
      import('./reset-password/reset-password.component').then(m => m.ResetPasswordComponent),
  },
  {
    path: 'admin/dashboard',
    loadComponent: () =>
      import('./admin/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  {
    path: 'admin/merge-album',
    loadComponent: () =>
      import('./admin/merge-album/merge-album.component').then(m => m.MergeAlbumComponent),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  {
    path: 'admin/merge-artist',
    loadComponent: () =>
      import('./admin/merge-artist/merge-artist.component').then(m => m.MergeArtistComponent),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  {
    path: 'admin/duplicate-albums',
    loadComponent: () =>
      import('./admin/duplicate-albums/duplicate-albums.component').then(
        m => m.DuplicateAlbumsComponent
      ),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  {
    path: 'admin/duplicate-artists',
    loadComponent: () =>
      import('./admin/duplicate-artists/duplicate-artists.component').then(
        m => m.DuplicateArtistsComponent
      ),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  // TEMPORARY jour4: catalogue upgrade tab (API docs/mise-a-niveau-catalogue.md, section 8)
  {
    path: 'admin/catalogue',
    loadComponent: () =>
      import('./admin/catalogue/catalogue.component').then(m => m.CatalogueComponent),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  {
    path: 'admin/reports',
    loadComponent: () => import('./admin/reports/reports.component').then(m => m.ReportsComponent),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  {
    path: 'admin/explore',
    loadComponent: () =>
      import('./admin/explore/admin-explore.component').then(m => m.AdminExploreComponent),
    canActivate: [AdminGuard],
    data: { noPreload: true },
  },
  // Development tool: every playlist cover, and the export page used by scripts/export-covers.mjs
  ...(environment.production
    ? []
    : [
        {
          path: 'covers',
          loadComponent: () =>
            import('./playlist-cover/cover-gallery/cover-gallery.component').then(
              m => m.CoverGalleryComponent
            ),
        },
      ]),
  {
    path: '**',
    loadComponent: () => import('./not-found/not-found.component').then(m => m.NotFoundComponent),
  },
];
