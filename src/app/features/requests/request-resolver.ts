import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { EMPTY, catchError, of } from 'rxjs';
import { describeHttpError } from '../../core/http/api-error';
import { NotificationService } from '../../core/notifications/notification-service';
import { ServiceRequest } from './request';
import { RequestApiService } from './request-api-service';

/**
 * Завантажує заявку до відкриття сторінки деталей чи редагування: без заявки ці сторінки
 * не мають сенсу. Некоректний id і 404 ведуть на «не знайдено», 403 — на «немає доступу»;
 * skipLocationChange залишає в адресному рядку саме ту адресу, яку відкривав користувач.
 */
export const requestResolver: ResolveFn<ServiceRequest> = route => {
  const router = inject(Router);
  const id = route.paramMap.get('id') ?? '';
  const redirect = (url: string) => new RedirectCommand(router.parseUrl(url), { skipLocationChange: true });

  if (!/^[1-9]\d{0,8}$/.test(id)) {
    return redirect('/not-found');
  }

  const notifications = inject(NotificationService);
  return inject(RequestApiService)
    .getById(Number(id))
    .pipe(
      catchError((error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : 0;
        if (status === 401) {
          return EMPTY; // перехід на вхід уже виконав errorInterceptor
        }
        if (status === 404) {
          return of(redirect('/not-found'));
        }
        if (status === 403) {
          return of(redirect('/forbidden'));
        }
        notifications.error(describeHttpError(error, 'Не вдалося завантажити заявку.'));
        return of(new RedirectCommand(router.parseUrl('/requests')));
      }),
    );
};
