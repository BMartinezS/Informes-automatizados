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
      import('./report-builder/report-builder.component').then(
        (m) => m.ReportBuilderComponent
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
    path: ':reportId/generate',
    loadComponent: () =>
      import('./generation-progress/generation-progress.component').then(
        (m) => m.GenerationProgressComponent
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
