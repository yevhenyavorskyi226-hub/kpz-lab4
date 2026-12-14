import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FakeAuthService } from '../../../testing/fake-auth';
import { AuthService } from './auth-service';
import { HasRole } from './has-role';

@Component({
  imports: [HasRole],
  template: `<button *appHasRole="['admin', 'dispatcher']">Видалити</button>`,
})
class HostComponent {}

describe('HasRole', () => {
  let auth: FakeAuthService;

  beforeEach(() => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: AuthService, useValue: auth }],
    });
  });

  it('показує елемент лише користувачу з дозволеною роллю й реагує на зміну входу', async () => {
    auth.signIn(['technician']);
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();

    auth.signIn(['dispatcher']);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('button')?.textContent).toContain('Видалити');

    auth.user.set(null);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
