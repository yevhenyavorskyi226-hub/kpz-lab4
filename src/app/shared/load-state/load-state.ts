import { Component, input, output } from '@angular/core';

/**
 * Перемикає стани loading / error / empty / success для будь-якого блоку з даними.
 * Вміст (стан success) передається через <ng-content>. Під час повторного завантаження
 * вже показані дані лишаються на екрані з позначкою aria-busy, щоб таблиця не «блимала».
 */
@Component({
  selector: 'app-load-state',
  templateUrl: './load-state.html',
  styleUrl: './load-state.css',
})
export class LoadState {
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  /** true, якщо даних немає (до першого завантаження теж). */
  readonly empty = input(false);
  readonly emptyText = input('Записів не знайдено.');
  readonly retry = output<void>();
}
