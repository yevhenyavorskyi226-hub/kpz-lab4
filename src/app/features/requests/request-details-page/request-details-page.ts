import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, effect, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, finalize, of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth-service';
import { HasRole } from '../../../core/auth/has-role';
import { DISPATCH_ROLES } from '../../../core/auth/roles';
import { describeHttpError } from '../../../core/http/api-error';
import { NotificationService } from '../../../core/notifications/notification-service';
import { ReferenceApiService } from '../../../core/reference/reference-api-service';
import { ConfirmDialog } from '../../../shared/confirm-dialog/confirm-dialog';
import { shortTime } from '../../../shared/dates';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import { RequestStatus, ServiceRequest, isOpen } from '../request';
import { RequestApiService } from '../request-api-service';
import { RequestWorkPanel } from '../request-work-panel/request-work-panel';

interface StatusAction {
  status: RequestStatus;
  label: string;
  /** Повідомлення про успіх (стан success). */
  doneText: string;
  /** Лише диспетчер або адміністратор (майстер не скасовує заявки). */
  dispatchOnly: boolean;
}

/** Переходи статусу, які дозволяє API: Assigned → InProgress → Completed, New/Assigned → Cancelled. */
const START: StatusAction = { status: 'InProgress', label: 'Розпочати роботу', doneText: 'Роботу розпочато.', dispatchOnly: false };
const COMPLETE: StatusAction = { status: 'Completed', label: 'Завершити заявку', doneText: 'Заявку завершено, суму розраховано.', dispatchOnly: false };
const CANCEL: StatusAction = { status: 'Cancelled', label: 'Скасувати заявку', doneText: 'Заявку скасовано.', dispatchOnly: true };

const STATUS_ACTIONS: Record<RequestStatus, StatusAction[]> = {
  New: [CANCEL],
  Assigned: [START, CANCEL],
  InProgress: [COMPLETE],
  Completed: [],
  Cancelled: [],
};

/**
 * Деталі заявки. Початкові дані приходять із resolver-а (input request), а після дій
 * сторінка сама перечитує заявку: linkedSignal скидається до нових даних resolver-а,
 * якщо користувач перейде на іншу заявку, і водночас дозволяє локальне оновлення.
 */
@Component({
  selector: 'app-request-details-page',
  imports: [RouterLink, DatePipe, CurrencyPipe, ReactiveFormsModule, HasRole, StatusBadge, ConfirmDialog, RequestWorkPanel],
  templateUrl: './request-details-page.html',
  styleUrl: './request-details-page.css',
})
export class RequestDetailsPage {
  private readonly api = inject(RequestApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly request = input.required<ServiceRequest>();
  protected readonly current = linkedSignal(() => this.request());

  protected readonly dispatchRoles = DISPATCH_ROLES;
  protected readonly shortTime = shortTime;
  protected readonly canDispatch = computed(() => this.auth.hasAnyRole(DISPATCH_ROLES));
  protected readonly isOpen = computed(() => isOpen(this.current().status));

  protected readonly statusActions = computed(() =>
    STATUS_ACTIONS[this.current().status].filter(a => !a.dispatchOnly || this.canDispatch()),
  );

  /** Призначати майстра можна, поки заявку не взято в роботу. */
  protected readonly canAssign = computed(
    () => this.canDispatch() && (this.current().status === 'New' || this.current().status === 'Assigned'),
  );
  protected readonly technicians = toSignal(
    this.auth.hasAnyRole(DISPATCH_ROLES)
      ? inject(ReferenceApiService).activeTechnicians().pipe(catchError(() => of([])))
      : of([]),
    { initialValue: [] },
  );
  protected readonly technicianControl = new FormControl<number | null>(null);

  protected readonly busy = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);

  private readonly deleteDialog = viewChild.required<ConfirmDialog>('deleteDialog');

  constructor() {
    // Select майстра показує поточного майстра заявки — і після перечитування даних.
    // effect, бо синхронізується не сигнал, а FormControl (зовнішній щодо сигналів стан).
    effect(() => this.technicianControl.setValue(this.current().technicianId, { emitEvent: false }));
  }

  changeStatus(action: StatusAction): void {
    this.run(this.api.changeStatus(this.current().id, action.status), action.doneText, 'status');
  }

  assignTechnician(): void {
    const technicianId = this.technicianControl.value;
    const message = technicianId === null ? 'Призначення майстра знято.' : 'Майстра призначено.';
    this.run(this.api.assignTechnician(this.current().id, technicianId), message, 'assign');
  }

  confirmDelete(): void {
    this.actionError.set(null);
    this.deleteDialog().open();
  }

  delete(): void {
    const id = this.current().id;
    this.busy.set('delete');
    this.api
      .delete(id)
      .pipe(
        finalize(() => this.busy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notifications.success(`Заявку №${id} видалено.`);
          void this.router.navigate(['/requests']);
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 404) {
            this.notifications.info(`Заявку №${id} вже видалено іншим користувачем.`);
            void this.router.navigate(['/requests']);
            return;
          }
          // 409: видаляти можна лише нові або скасовані заявки — пояснення дає сервер.
          this.actionError.set(describeHttpError(error, 'Не вдалося видалити заявку.'));
        },
      });
  }

  /** Перечитує заявку після дії: сума, статус і роботи змінюються на сервері. */
  refresh(): void {
    this.api
      .getById(this.current().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: request => this.current.set(request),
        error: (error: unknown) => this.actionError.set(describeHttpError(error, 'Не вдалося оновити дані заявки.')),
      });
  }

  private run(action$: Observable<void>, successText: string, busyKey: string): void {
    this.actionError.set(null);
    this.busy.set(busyKey);
    action$
      .pipe(
        finalize(() => this.busy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notifications.success(successText);
          this.refresh();
        },
        error: (error: unknown) => this.actionError.set(describeHttpError(error, 'Дію не виконано.')),
      });
  }
}
