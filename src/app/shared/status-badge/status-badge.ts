import { Component, input } from '@angular/core';
import { RequestLabelPipe } from '../request-label-pipe';

/** Кольорова позначка статусу або пріоритету. Колір дублюється текстом, тож не є єдиним носієм змісту. */
@Component({
  selector: 'app-status-badge',
  imports: [RequestLabelPipe],
  template: `<span [class]="'badge badge--' + value().toLowerCase()">{{ value() | requestLabel }}</span>`,
  styleUrl: './status-badge.css',
})
export class StatusBadge {
  readonly value = input.required<string>();
}
