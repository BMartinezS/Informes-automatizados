import { Routes } from '@angular/router';

export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./report-list/report-list.component').then(
        (m) => m.ReportListComponent
      ),
  },
  {
    path: 'new',
    loadComponent: () =>
      import(
        './report-builder/report-type-selector/report-type-selector.component'
      ).then((m) => m.ReportTypeSelectorComponent),
  },
  {
    path: 'builder/:reportId',
    loadComponent: () =>
      import('./living-builder/living-builder.component').then(
        (m) => m.LivingBuilderComponent
      ),
  },
  {
    path: 'living/:reportId',
    loadComponent: () =>
      import('./living-builder/living-builder.component').then(
        (m) => m.LivingBuilderComponent
      ),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./report-preview/report-preview.component').then(
        (m) => m.ReportPreviewComponent
      ),
  },
];
