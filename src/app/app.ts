import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Header } from './core/layout/header/header';
import { ToastHost } from './core/layout/toast-host/toast-host';

@Component({
  imports: [RouterOutlet, Header, ToastHost],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly routerEvents = inject(Router).events.pipe(
    filter(e => e instanceof NavigationStart || e instanceof NavigationEnd
      || e instanceof NavigationCancel || e instanceof NavigationError),
    map(e => e instanceof NavigationStart),
  );

  /** Навігація триває (resolver чекає на API або вантажиться лінивий chunk) — показуємо смугу прогресу. */
  readonly navigating = toSignal(this.routerEvents, { initialValue: false });
}
