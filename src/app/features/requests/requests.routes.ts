import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role-guard';
import { DISPATCH_ROLES } from '../../core/auth/roles';
import { unsavedChangesGuard } from '../../core/forms/unsaved-changes-guard';
import { RequestDetailsPage } from './request-details-page/request-details-page';
import { RequestFormPage } from './request-form-page/request-form-page';
import { requestResolver } from './request-resolver';
import { RequestsPage } from './requests-page/requests-page';

/** Маршрути розділу «Заявки». Файл підключається через loadChildren, тож увесь розділ — окремий chunk. */
export default [
  { path: '', component: RequestsPage, title: 'Заявки' },
  {
    path: 'new',
    component: RequestFormPage,
    title: 'Нова заявка',
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: DISPATCH_ROLES },
  },
  {
    path: ':id',
    component: RequestDetailsPage,
    title: route => `Заявка №${route.paramMap.get('id')}`,
    resolve: { request: requestResolver },
  },
  {
    path: ':id/edit',
    component: RequestFormPage,
    title: route => `Редагування заявки №${route.paramMap.get('id')}`,
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    resolve: { request: requestResolver },
    data: { roles: DISPATCH_ROLES },
  },
] satisfies Routes;
