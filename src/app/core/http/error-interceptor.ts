import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth-service';
import { NotificationService } from '../notifications/notification-service';

/**
 * Спільна реакція на 401 від API: маркер прострочено або відкликано, тож локальну сесію
 * очищаємо й відправляємо на вхід. Помилка передається далі, щоб сторінка могла
 * показати власний стан error.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notifications = inject(NotificationService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && req.url.startsWith(environment.apiUrl)) {
        auth.clearSession();
        notifications.info('Сесія завершилася. Увійдіть знову.');
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};
