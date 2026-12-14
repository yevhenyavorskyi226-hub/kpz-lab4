import { Pipe, PipeTransform } from '@angular/core';

const LABELS: Record<string, string> = {
  // статуси заявки
  New: 'Нова',
  Assigned: 'Призначена',
  InProgress: 'У роботі',
  Completed: 'Виконана',
  Cancelled: 'Скасована',
  // пріоритети
  Low: 'Низький',
  Normal: 'Звичайний',
  High: 'Високий',
  Urgent: 'Терміновий',
};

/**
 * Перекладає значення статусу чи пріоритету заявки, які API повертає як назви enum,
 * на українську: {{ request.status | requestLabel }} → «У роботі».
 * Чистий (pure) pipe: перераховується лише тоді, коли змінюється вхідне значення.
 */
@Pipe({
  name: 'requestLabel',
})
export class RequestLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '—';
    }
    return LABELS[value] ?? value;
  }
}
