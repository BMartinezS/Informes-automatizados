import { Routes } from '@angular/router';

export const PATIENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./patient-list/patient-list.component').then(
        (m) => m.PatientListComponent
      ),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./patient-form/patient-form.component').then(
        (m) => m.PatientFormComponent
      ),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./patient-detail/patient-detail.component').then(
        (m) => m.PatientDetailComponent
      ),
  },
  {
    path: ':id/edit',
    loadComponent: () =>
      import('./patient-form/patient-form.component').then(
        (m) => m.PatientFormComponent
      ),
  },
  {
    path: ':patientId/sessions/new',
    loadComponent: () =>
      import('../sessions/session-input/session-input.component').then(
        (m) => m.SessionInputComponent
      ),
  },
  {
    path: ':patientId/sessions/:sessionId',
    loadComponent: () =>
      import('../sessions/session-input/session-input.component').then(
        (m) => m.SessionInputComponent
      ),
  },
];
