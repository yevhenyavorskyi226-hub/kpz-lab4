import { Component, inject } from '@angular/core';
import { NotificationService } from '../../notifications/notification-service';

@Component({
  selector: 'app-toast-host',
  templateUrl: './toast-host.html',
  styleUrl: './toast-host.css',
})
export class ToastHost {
  protected readonly notifications = inject(NotificationService);
}
