import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { AuthService } from './auth-service';

/**
 * canMatch, а не canActivate: для неавтентифікованого користувача маршрут не збігається,
 * тож код лінивого розділу навіть не завантажується. Замість нього — перехід на /login.
 */
export const authGuard: CanMatchFn = (_route, segments) => {
  if (inject(AuthService).isAuthenticated()) {
    return true;
  }
  const returnUrl = '/' + segments.map(segment => segment.path).join('/');
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl } });
};
