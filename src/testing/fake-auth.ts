import { signal } from '@angular/core';
import { CurrentUser } from '../app/core/auth/auth-service';
import { Role } from '../app/core/auth/roles';

/** Підміна AuthService для тестів: керований вручну користувач і маркер. */
export class FakeAuthService {
  readonly user = signal<CurrentUser | null>(null);
  accessToken: string | null = null;
  readonly clearSession = vi.fn(() => this.user.set(null));

  signIn(roles: Role[], token = 'test-token'): void {
    this.user.set({ id: 'u-1', userName: 'tester', roles });
    this.accessToken = token;
  }

  isAuthenticated(): boolean {
    return this.user() !== null;
  }

  token(): string | null {
    return this.isAuthenticated() ? this.accessToken : null;
  }

  hasAnyRole(roles: readonly Role[]): boolean {
    return this.user()?.roles.some(role => roles.includes(role)) ?? false;
  }
}
