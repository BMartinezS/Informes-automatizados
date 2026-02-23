import { Routes } from '@angular/router';

export const TEMPLATES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./template-list/template-list.component').then(
        (m) => m.TemplateListComponent
      ),
  },
  {
    path: 'gallery',
    loadComponent: () =>
      import('./template-gallery/template-gallery.component').then(
        (m) => m.TemplateGalleryComponent
      ),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./template-form/template-form.component').then(
        (m) => m.TemplateFormComponent
      ),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./template-detail/template-detail.component').then(
        (m) => m.TemplateDetailComponent
      ),
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./template-form/template-form.component').then(
        (m) => m.TemplateFormComponent
      ),
  },
];
