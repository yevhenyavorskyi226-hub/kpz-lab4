import { Service, signal } from '@angular/core';

export type NotificationKind = 'success' | 'error' | 'info';

export interface Notification {
  id: number;
  kind: NotificationKind;
  text: string;
}

/** Короткі повідомлення (стан success після збереження, видалення тощо). Стан спільний для всіх сторінок. */
@Service()
export class NotificationService {
  private nextId = 1;
  private readonly items = signal<Notification[]>([]);
  readonly notifications = this.items.asReadonly();

  success(text: string): void {
    this.show('success', text);
  }

  error(text: string): void {
    this.show('error', text);
  }

  info(text: string): void {
    this.show('info', text);
  }

  dismiss(id: number): void {
    this.items.update(items => items.filter(item => item.id !== id));
  }

  private show(kind: NotificationKind, text: string): void {
    const id = this.nextId++;
    this.items.update(items => [...items, { id, kind, text }]);
    setTimeout(() => this.dismiss(id), kind === 'error' ? 8000 : 4000);
  }
}
