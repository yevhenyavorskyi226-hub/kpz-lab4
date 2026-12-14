import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth-service';
import { Role } from './roles';

/**
 * Дозволені ролі задаються в data.roles маршруту. Guard лише керує навігацією
 * в інтерфейсі; ті самі обмеження API перевіряє політиками авторизації на сервері.
 */
export const roleGuard: CanActivateFn = route => {
  const roles = (route.data['roles'] ?? []) as readonly Role[];
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }
  return auth.hasAnyRole(roles) ? true : router.createUrlTree(['/forbidden']);
};
