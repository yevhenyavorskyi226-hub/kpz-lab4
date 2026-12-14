import { HttpClient, HttpParams } from '@angular/common/http';
import { DOCUMENT, Service, computed, inject, signal } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Role } from './roles';

/** Дані поточного користувача з маркера доступу — лише для інтерфейсу, права перевіряє API. */
export interface CurrentUser {
  id: string;
  userName: string;
  roles: Role[];
}

interface Session {
  accessToken: string;
  idToken: string;
  /** Unix-час (мс), коли маркер доступу перестане бути дійсним. */
  expiresAt: number;
}

interface PkceState {
  state: string;
  verifier: string;
  returnUrl: string;
}

interface TokenResponse {
  access_token: string;
  id_token: string;
  expires_in: number;
}

const SESSION_KEY = 'kpz.session';
const PKCE_KEY = 'kpz.pkce';
const KNOWN_ROLES: readonly Role[] = ['admin', 'dispatcher', 'technician'];

/**
 * Вхід через Keycloak за схемою Authorization Code + PKCE (RFC 7636).
 * kpz-spa — публічний клієнт: секрету в застосунку немає, а перехоплений code
 * без code_verifier обміняти на маркер не можна.
 * Маркер зберігається в sessionStorage: він переживає перезавантаження вкладки,
 * але не потрапляє в інші вкладки й зникає після її закриття.
 */
@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly storage = this.document.defaultView?.sessionStorage;
  private readonly endpoint = `${environment.auth.issuer}/protocol/openid-connect`;

  private readonly session = signal<Session | null>(this.restoreSession());

  readonly user = computed<CurrentUser | null>(() => {
    const session = this.session();
    return session ? userFromToken(session.accessToken) : null;
  });

  /** Метод, а не computed: строк дії залежить від часу, а не лише від сигналу. */
  isAuthenticated(): boolean {
    const session = this.session();
    return session !== null && session.expiresAt > Date.now();
  }

  token(): string | null {
    const session = this.session();
    return session && session.expiresAt > Date.now() ? session.accessToken : null;
  }

  hasAnyRole(roles: readonly Role[]): boolean {
    const user = this.user();
    return this.isAuthenticated() && !!user && user.roles.some(role => roles.includes(role));
  }

  /** Перенаправляє браузер на сторінку входу Keycloak. */
  async login(returnUrl = '/requests'): Promise<void> {
    const state = randomString(16);
    const verifier = randomString(32);
    const challenge = await sha256Base64Url(verifier);
    this.storage?.setItem(PKCE_KEY, JSON.stringify({ state, verifier, returnUrl } satisfies PkceState));

    const params = new HttpParams({
      fromObject: {
        client_id: environment.auth.clientId,
        redirect_uri: this.redirectUri(),
        response_type: 'code',
        scope: 'openid',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
      },
    });
    this.document.location.assign(`${this.endpoint}/auth?${params.toString()}`);
  }

  /** Обмінює code з адреси повернення на маркери; повертає адресу, куди йшов користувач. */
  completeLogin(code: string | null, state: string | null): Observable<string> {
    const saved = this.readPkce();
    this.storage?.removeItem(PKCE_KEY);
    if (!code || !saved || saved.state !== state) {
      return throwError(() => new Error('Некоректна відповідь сервера автентифікації (state не збігається).'));
    }

    const body = new HttpParams({
      fromObject: {
        grant_type: 'authorization_code',
        client_id: environment.auth.clientId,
        redirect_uri: this.redirectUri(),
        code,
        code_verifier: saved.verifier,
      },
    });
    return this.http.post<TokenResponse>(`${this.endpoint}/token`, body).pipe(
      map(response => {
        this.saveSession({
          accessToken: response.access_token,
          idToken: response.id_token,
          expiresAt: Date.now() + response.expires_in * 1000,
        });
        return saved.returnUrl;
      }),
    );
  }

  /** Локальний вихід: маркер видаляється, сесія в Keycloak лишається. Використовується після 401. */
  clearSession(): void {
    this.storage?.removeItem(SESSION_KEY);
    this.session.set(null);
  }

  /** Повний вихід: також завершує сесію в Keycloak (RP-initiated logout). */
  logout(): void {
    const idToken = this.session()?.idToken;
    this.clearSession();
    const params = new HttpParams({
      fromObject: {
        client_id: environment.auth.clientId,
        post_logout_redirect_uri: `${this.document.location.origin}/login`,
        ...(idToken ? { id_token_hint: idToken } : {}),
      },
    });
    this.document.location.assign(`${this.endpoint}/logout?${params.toString()}`);
  }

  private redirectUri(): string {
    return `${this.document.location.origin}/auth/callback`;
  }

  private saveSession(session: Session): void {
    this.storage?.setItem(SESSION_KEY, JSON.stringify(session));
    this.session.set(session);
  }

  private restoreSession(): Session | null {
    const session = parseJson<Session>(this.storage?.getItem(SESSION_KEY));
    return session && session.expiresAt > Date.now() ? session : null;
  }

  private readPkce(): PkceState | null {
    return parseJson<PkceState>(this.storage?.getItem(PKCE_KEY));
  }
}

/** Читає claims з payload JWT. Підпис не перевіряється — це робить API. */
export function userFromToken(token: string): CurrentUser | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(payload), c => c.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes)) as {
      sub?: string;
      preferred_username?: string;
      roles?: string[];
    };
    return {
      id: claims.sub ?? '',
      userName: claims.preferred_username ?? '',
      roles: (claims.roles ?? []).filter((r): r is Role => KNOWN_ROLES.includes(r as Role)),
    };
  } catch {
    return null;
  }
}

function parseJson<T>(value: string | null | undefined): T | null {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function base64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(byteCount: number): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(byteCount)));
}

async function sha256Base64Url(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return base64Url(new Uint8Array(digest));
}
