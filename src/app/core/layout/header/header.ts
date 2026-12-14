import { Component, computed, inject } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../auth/auth-service';
import { HasRole } from '../../auth/has-role';
import { DISPATCH_ROLES, ROLE_LABELS } from '../../auth/roles';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, HasRole],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  protected readonly auth = inject(AuthService);
  protected readonly dispatchRoles = DISPATCH_ROLES;
  /** «Заявки» активні на списку з будь-якими фільтрами (query), але не на /requests/new. */
  protected readonly requestsLinkMatch: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored',
  };

  /** Майстер бачить лише власні заявки — пункт меню називається відповідно. */
  protected readonly requestsLabel = computed(() =>
    this.auth.hasAnyRole(DISPATCH_ROLES) ? 'Заявки' : 'Мої заявки',
  );

  protected readonly roleText = computed(() =>
    (this.auth.user()?.roles ?? []).map(role => ROLE_LABELS[role]).join(', '),
  );
}
