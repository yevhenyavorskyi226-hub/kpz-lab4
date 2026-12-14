import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, debounceTime, distinctUntilChanged, finalize, map, of, startWith, switchMap } from 'rxjs';
import { HasUnsavedChanges } from '../../../core/forms/unsaved-changes-guard';
import { describeHttpError, readProblem, toFieldName } from '../../../core/http/api-error';
import { NotificationService } from '../../../core/notifications/notification-service';
import { Address, ClientListItem, Technician, formatAddress } from '../../../core/reference/reference';
import { ReferenceApiService } from '../../../core/reference/reference-api-service';
import { addDays, shortTime, todayIso } from '../../../shared/dates';
import { RequestLabelPipe } from '../../../shared/request-label-pipe';
import { REQUEST_PRIORITIES, RequestPriority, ServiceRequest, UpdateRequest } from '../request';
import { RequestApiService } from '../request-api-service';
import { minTrimmedLength, notInPast, slotOrder } from '../request-validators';

/** Порядок полів на формі — для переходу фокусу на перше некоректне поле. */
const FIELD_ORDER = ['clientId', 'addressId', 'technicianId', 'description', 'scheduledDate', 'slotStart', 'slotEnd', 'priority'] as const;

/**
 * Створення (/requests/new) і редагування (/requests/:id/edit) заявки.
 * Клієнтські валідатори лише підказують користувачу; остаточно дані перевіряє API,
 * і його відповіді 400/409/422 показуються біля відповідних полів або над формою.
 */
@Component({
  selector: 'app-request-form-page',
  imports: [ReactiveFormsModule, RouterLink, RequestLabelPipe],
  templateUrl: './request-form-page.html',
  styleUrl: './request-form-page.css',
})
export class RequestFormPage implements OnInit, HasUnsavedChanges {
  private readonly api = inject(RequestApiService);
  private readonly reference = inject(ReferenceApiService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Заявка з resolver-а; її немає в режимі створення. */
  readonly request = input<ServiceRequest>();
  protected readonly isEdit = computed(() => this.request() !== undefined);

  protected readonly priorities = REQUEST_PRIORITIES;
  protected readonly formatAddress = formatAddress;
  protected readonly today = todayIso();

  protected readonly form = this.fb.group(
    {
      clientId: this.fb.control<number | null>(null, Validators.required),
      addressId: this.fb.control<number | null>(null, Validators.required),
      technicianId: this.fb.control<number | null>(null),
      description: ['', [Validators.required, minTrimmedLength(5), Validators.maxLength(1000)]],
      scheduledDate: [addDays(this.today, 1), [Validators.required, notInPast()]],
      slotStart: ['09:00', Validators.required],
      slotEnd: ['11:00', Validators.required],
      priority: this.fb.control<RequestPriority>('Normal', Validators.required),
    },
    { validators: slotOrder },
  );

  /** Пошук клієнта — окреме поле поза формою: його значення не надсилається на сервер. */
  protected readonly clientSearch = new FormControl('', { nonNullable: true });
  protected readonly clients = signal<ClientListItem[]>([]);
  protected readonly clientsLoading = signal(false);
  private readonly selectedClient = signal<ClientListItem | null>(null);
  /** Обраний клієнт лишається у списку, навіть якщо новий пошук його не повернув. */
  protected readonly clientOptions = computed(() => {
    const selected = this.selectedClient();
    const list = this.clients();
    return selected && !list.some(c => c.id === selected.id) ? [selected, ...list] : list;
  });

  protected readonly addresses = signal<Address[]>([]);
  protected readonly addressesLoading = signal(false);
  protected readonly technicians = signal<Technician[]>([]);
  protected readonly referenceError = signal<string | null>(null);

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  private saved = false;

  ngOnInit(): void {
    const request = this.request();
    if (request) {
      this.fillForEdit(request);
    } else {
      this.loadReferenceData();
    }
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.saved;
  }

  save(): void {
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }

    const v = this.form.getRawValue();
    const body: UpdateRequest = {
      description: v.description.trim(),
      scheduledDate: v.scheduledDate,
      slotStart: v.slotStart,
      slotEnd: v.slotEnd,
      priority: v.priority,
    };
    const existing = this.request();
    let save$: Observable<number>;
    if (existing) {
      save$ = this.api.update(existing.id, body).pipe(map(() => existing.id));
    } else if (v.clientId !== null && v.addressId !== null) {
      save$ = this.api
        .create({ ...body, clientId: v.clientId, addressId: v.addressId, technicianId: v.technicianId })
        .pipe(map(created => created.id));
    } else {
      return;
    }

    this.saving.set(true);
    save$.pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: id => {
        this.saved = true;
        this.notifications.success(existing ? `Заявку №${id} оновлено.` : `Заявку №${id} створено.`);
        void this.router.navigate(['/requests', id]);
      },
      error: (error: unknown) => this.showServerError(error),
    });
  }

  /** Повідомлення про помилку поля або null, якщо поле ще не чіпали чи воно коректне. */
  protected fieldError(name: (typeof FIELD_ORDER)[number]): string | null {
    const control = this.form.controls[name];
    if (!control.touched) {
      return null;
    }
    if (name === 'slotEnd' && this.form.hasError('slotOrder')) {
      return 'Кінець вікна має бути пізніше за початок.';
    }
    const errors = control.errors;
    if (!errors) {
      return null;
    }
    if (errors['server']) return errors['server'] as string;
    if (errors['required']) return 'Обов’язкове поле.';
    if (errors['minTrimmedLength']) return `Щонайменше ${errors['minTrimmedLength'].requiredLength} символів.`;
    if (errors['maxlength']) return `Не більше ${errors['maxlength'].requiredLength} символів.`;
    if (errors['notInPast']) return 'Дата виїзду не може бути в минулому.';
    return 'Некоректне значення.';
  }

  /**
   * Серверна валідація: 400 — помилки окремих полів (ключі ValidationProblemDetails
   * зіставляються з назвами полів форми), 409 під час створення — майстер зайнятий
   * у цьому вікні (знає лише сервер), інші коди — повідомлення над формою.
   */
  private showServerError(error: unknown): void {
    const problem = readProblem(error);
    const status = error instanceof HttpErrorResponse ? error.status : 0;

    if (status === 400 && problem.errors) {
      const unmatched: string[] = [];
      for (const [key, messages] of Object.entries(problem.errors)) {
        const control = this.form.get(toFieldName(key));
        if (control) {
          control.setErrors({ ...control.errors, server: messages[0] });
          control.markAsTouched();
        } else {
          unmatched.push(messages[0]);
        }
      }
      this.formError.set(unmatched.length ? unmatched.join(' ') : 'Сервер відхилив дані — виправте позначені поля.');
      this.focusFirstInvalid();
      return;
    }

    if (status === 409 && !this.isEdit() && this.form.controls.technicianId.value !== null) {
      this.form.controls.technicianId.setErrors({ server: problem.detail ?? 'Майстер зайнятий у цьому вікні.' });
      this.form.controls.technicianId.markAsTouched();
    }
    const title = problem.title && status >= 400 && status < 500 ? `${problem.title}. ` : '';
    this.formError.set(title + describeHttpError(error, 'Не вдалося зберегти заявку.'));
  }

  private fillForEdit(request: ServiceRequest): void {
    this.form.patchValue({
      clientId: request.clientId,
      addressId: request.addressId,
      technicianId: request.technicianId,
      description: request.description,
      scheduledDate: request.scheduledDate,
      slotStart: shortTime(request.slotStart),
      slotEnd: shortTime(request.slotEnd),
      priority: request.priority,
    });
    // Клієнта, адресу й майстра PUT /requests/{id} не змінює — поля лише для читання.
    this.form.controls.clientId.disable();
    this.form.controls.addressId.disable();
    this.form.controls.technicianId.disable();
  }

  private loadReferenceData(): void {
    this.reference
      .activeTechnicians()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: list => this.technicians.set(list),
        error: (e: unknown) => this.referenceError.set(describeHttpError(e, 'Не вдалося завантажити майстрів.')),
      });

    this.clientSearch.valueChanges
      .pipe(
        startWith(''),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(search => {
          this.clientsLoading.set(true);
          return this.reference.searchClients(search).pipe(
            catchError((e: unknown) => {
              this.referenceError.set(describeHttpError(e, 'Не вдалося завантажити клієнтів.'));
              return of([]);
            }),
            finalize(() => this.clientsLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(list => this.clients.set(list));

    // Новий клієнт → його адреси; якщо адреса одна, її обрано автоматично.
    this.form.controls.clientId.valueChanges
      .pipe(
        distinctUntilChanged(),
        switchMap(clientId => {
          this.selectedClient.set(this.clientOptions().find(c => c.id === clientId) ?? null);
          this.form.controls.addressId.reset(null);
          this.addresses.set([]);
          if (clientId === null) {
            return of([]);
          }
          this.addressesLoading.set(true);
          return this.reference.clientAddresses(clientId).pipe(
            catchError((e: unknown) => {
              this.referenceError.set(describeHttpError(e, 'Не вдалося завантажити адреси клієнта.'));
              return of([]);
            }),
            finalize(() => this.addressesLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(addresses => {
        this.addresses.set(addresses);
        if (addresses.length === 1) {
          this.form.controls.addressId.setValue(addresses[0].id);
        }
      });
  }

  private focusFirstInvalid(): void {
    const name = FIELD_ORDER.find(
      n => this.form.controls[n].invalid || (n === 'slotEnd' && this.form.hasError('slotOrder')),
    );
    if (name) {
      this.host.nativeElement.querySelector<HTMLElement>(`#rf-${name}`)?.focus();
    }
  }
}
