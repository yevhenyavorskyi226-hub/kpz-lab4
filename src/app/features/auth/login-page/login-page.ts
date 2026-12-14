import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth-service';

@Component({
  selector: 'app-login-page',
  imports: [RouterLink],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css',
})
export class LoginPage {
  protected readonly auth = inject(AuthService);

  /** ?returnUrl=… — сторінка, яку користувач відкривав до входу (через withComponentInputBinding). */
  readonly returnUrl = input<string>();
  readonly redirecting = signal(false);

  async login(): Promise<void> {
    this.redirecting.set(true);
    // Повертаємося лише на внутрішні адреси, щоб параметр не використали для переходу на чужий сайт.
    const url = this.returnUrl();
    await this.auth.login(url?.startsWith('/') && !url.startsWith('//') ? url : '/requests');
  }
}
