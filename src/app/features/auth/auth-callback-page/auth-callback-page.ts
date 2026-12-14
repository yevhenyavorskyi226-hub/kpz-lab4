import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth-service';

/** Адреса повернення з Keycloak: обмінює code на маркер і переходить туди, куди йшов користувач. */
@Component({
  selector: 'app-auth-callback-page',
  imports: [RouterLink],
  templateUrl: './auth-callback-page.html',
})
export class AuthCallbackPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly code = input<string>();
  readonly state = input<string>();
  /** Keycloak повертає error, якщо користувач скасував вхід або клієнта налаштовано неправильно. */
  readonly error = input<string>();

  readonly failure = signal<string | null>(null);

  ngOnInit(): void {
    if (this.error()) {
      this.failure.set(`Keycloak відхилив вхід: ${this.error()}.`);
      return;
    }
    this.auth
      .completeLogin(this.code() ?? null, this.state() ?? null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: returnUrl => void this.router.navigateByUrl(returnUrl, { replaceUrl: true }),
        error: (err: unknown) =>
          this.failure.set(err instanceof Error ? err.message : 'Не вдалося отримати маркер доступу.'),
      });
  }
}
