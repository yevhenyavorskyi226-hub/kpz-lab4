import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { AuthService } from './auth-service';
import { Role } from './roles';

/**
 * Структурна директива: *appHasRole="['admin', 'dispatcher']" показує елемент лише
 * користувачам із однією з ролей. Це зручність інтерфейсу, а не захист: прихована
 * кнопка не заважає надіслати запит напряму, тому права перевіряє API.
 */
@Directive({
  selector: '[appHasRole]',
})
export class HasRole {
  private readonly auth = inject(AuthService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);
  private hasView = false;

  readonly appHasRole = input.required<readonly Role[]>();

  constructor() {
    // effect виправданий: потрібно синхронізувати DOM (не інший сигнал) зі станом входу й ролями.
    effect(() => {
      const allowed = this.auth.hasAnyRole(this.appHasRole());
      if (allowed && !this.hasView) {
        this.container.createEmbeddedView(this.template);
        this.hasView = true;
      } else if (!allowed && this.hasView) {
        this.container.clear();
        this.hasView = false;
      }
    });
  }
}
