import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth-service';

/** Додає маркер доступу до запитів на API. Стороннім адресам (Keycloak тощо) маркер не надсилається. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  if (!token || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }
  // HttpRequest незмінний, тому заголовок додається до копії запиту.
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
