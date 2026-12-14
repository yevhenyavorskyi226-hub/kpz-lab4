import { TestBed } from '@angular/core/testing';
import { CanMatchFn, Route, UrlSegment, UrlTree, provideRouter } from '@angular/router';
import { FakeAuthService } from '../../../testing/fake-auth';
import { authGuard } from './auth-guard';
import { AuthService } from './auth-service';

describe('authGuard', () => {
  const executeGuard: CanMatchFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => authGuard(...guardParameters));
  const segments = [new UrlSegment('requests', {}), new UrlSegment('15', {})];
  const snapshot = {} as Parameters<CanMatchFn>[2];
  let auth: FakeAuthService;

  beforeEach(() => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
  });

  it('без входу веде на /login і запам’ятовує адресу повернення', () => {
    const result = executeGuard({} as Route, segments, snapshot) as UrlTree;
    expect(result.toString()).toBe('/login?returnUrl=%2Frequests%2F15');
  });

  it('після входу маршрут збігається', () => {
    auth.signIn(['technician']);
    expect(executeGuard({} as Route, segments, snapshot)).toBe(true);
  });
});
