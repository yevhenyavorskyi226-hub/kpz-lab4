import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService, userFromToken } from './auth-service';

/** JWT без підпису: для інтерфейсу потрібен лише payload. */
function fakeJwt(claims: object): string {
  const encode = (value: object) =>
    btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encode({ alg: 'none' })}.${encode(claims)}.`;
}

describe('AuthService', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('userFromToken читає ім’я та відомі ролі з claims маркера', () => {
    const user = userFromToken(fakeJwt({ sub: 'id-1', preferred_username: 'tech1', roles: ['technician', 'offline_access'] }));
    expect(user).toEqual({ id: 'id-1', userName: 'tech1', roles: ['technician'] });
    expect(userFromToken('not-a-jwt')).toBeNull();
  });

  it('completeLogin відхиляє відповідь із чужим state і не звертається до Keycloak', () => {
    sessionStorage.setItem('kpz.pkce', JSON.stringify({ state: 'expected', verifier: 'v', returnUrl: '/requests' }));
    const auth = TestBed.inject(AuthService);
    let error: unknown;
    auth.completeLogin('code', 'forged').subscribe({ error: e => (error = e) });

    expect(error).toBeInstanceOf(Error);
    TestBed.inject(HttpTestingController).verify();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('completeLogin обмінює code на маркер (з code_verifier) і зберігає сесію', () => {
    sessionStorage.setItem('kpz.pkce', JSON.stringify({ state: 's1', verifier: 'verifier-1', returnUrl: '/requests/15' }));
    const auth = TestBed.inject(AuthService);
    let returnUrl = '';
    auth.completeLogin('code-1', 's1').subscribe(url => (returnUrl = url));

    const req = TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/protocol/openid-connect/token'));
    expect(req.request.body.get('code_verifier')).toBe('verifier-1');
    expect(req.request.body.get('grant_type')).toBe('authorization_code');
    req.flush({
      access_token: fakeJwt({ sub: 'id-2', preferred_username: 'dispatcher1', roles: ['dispatcher'] }),
      id_token: 'id-token',
      expires_in: 300,
    });

    expect(returnUrl).toBe('/requests/15');
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.hasAnyRole(['admin', 'dispatcher'])).toBe(true);
    expect(auth.hasAnyRole(['technician'])).toBe(false);
  });
});
