import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { FakeAuthService } from '../../../testing/fake-auth';
import { AuthService } from './auth-service';
import { roleGuard } from './role-guard';
import { DISPATCH_ROLES } from './roles';

describe('roleGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => roleGuard(...guardParameters));
  const route = { data: { roles: DISPATCH_ROLES } } as unknown as ActivatedRouteSnapshot;
  const state = {} as RouterStateSnapshot;
  let auth: FakeAuthService;

  beforeEach(() => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  it('пропускає диспетчера на маршрут для диспетчерів', () => {
    auth.signIn(['dispatcher']);
    expect(executeGuard(route, state)).toBe(true);
  });

  it('майстра перенаправляє на /forbidden', () => {
    auth.signIn(['technician']);
    const result = executeGuard(route, state) as UrlTree;
    expect(result.toString()).toBe('/forbidden');
  });

  it('неавтентифікованого користувача перенаправляє на /login', () => {
    const result = executeGuard(route, state) as UrlTree;
    expect(result.toString()).toBe('/login');
  });
});
