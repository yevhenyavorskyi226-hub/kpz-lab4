import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormGroupDirective, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, Subject, catchError, finalize, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth-service';
import { HasRole } from '../../../core/auth/has-role';
import { WORK_ROLES } from '../../../core/auth/roles';
import { describeHttpError } from '../../../core/http/api-error';
import { NotificationService } from '../../../core/notifications/notification-service';
import { ReferenceApiService } from '../../../core/reference/reference-api-service';
import { ServiceRequest } from '../request';
import { RequestApiService } from '../request-api-service';
import { minTrimmedLength } from '../request-validators';

/**
 * Виконані роботи й використані матеріали заявки. Майстер (або адміністратор) додає їх,
 * поки заявка в роботі; сервер дозволяє це лише майстру, призначеному на заявку.
 */
@Component({
  selector: 'app-request-work-panel',
  imports: [CurrencyPipe, ReactiveFormsModule, HasRole],
  templateUrl: './request-work-panel.html',
  styleUrl: './request-work-panel.css',
})
export class RequestWorkPanel {
  private readonly api = inject(RequestApiService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly reference = inject(ReferenceApiService);

  readonly request = input.required<ServiceRequest>();
  /** Дані заявки змінилися на сервері — батьківська сторінка перечитує її. */
  readonly changed = output<void>();

  protected readonly workRoles = WORK_ROLES;
  protected readonly canRecord = computed(
    () => this.request().status === 'InProgress' && this.auth.hasAnyRole(WORK_ROLES),
  );

  /** Поточна сума: API рахує TotalAmount лише під час закриття, тож до того показуємо попередню. */
  protected readonly worksTotal = computed(() => this.request().workItems.reduce((sum, w) => sum + w.price, 0));
  protected readonly materialsTotal = computed(() =>
    this.request().materials.reduce((sum, m) => sum + m.quantity * m.unitPrice, 0),
  );
  protected readonly total = computed(() => this.worksTotal() + this.materialsTotal());

  /** Каталог матеріалів із залишками; перечитується після списання, щоб залишок був актуальним. */
  private readonly reloadMaterials$ = new Subject<void>();
  protected readonly materials = toSignal(
    this.auth.hasAnyRole(WORK_ROLES)
      ? this.reloadMaterials$.pipe(
          startWith(undefined),
          switchMap(() => this.reference.materials().pipe(catchError(() => of([])))),
        )
      : of([]),
    { initialValue: [] },
  );

  protected readonly workForm = this.fb.group({
    description: ['', [Validators.required, minTrimmedLength(3), Validators.maxLength(300)]],
    price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0), Validators.max(1_000_000)]),
  });

  protected readonly materialForm = this.fb.group({
    materialId: this.fb.control<number | null>(null, Validators.required),
    quantity: this.fb.control<number | null>(1, [Validators.required, Validators.min(1), Validators.max(10_000)]),
  });

  protected readonly busy = signal<'work' | 'material' | null>(null);
  protected readonly error = signal<string | null>(null);

  addWork(formDirective: FormGroupDirective): void {
    const { description, price } = this.workForm.getRawValue();
    if (this.workForm.invalid || price === null) {
      this.workForm.markAllAsTouched();
      return;
    }
    this.submit(this.api.addWorkItem(this.request().id, { description: description.trim(), price }), 'work', () => {
      formDirective.resetForm();
      this.notifications.success('Роботу додано.');
    });
  }

  setMaterial(): void {
    const { materialId, quantity } = this.materialForm.getRawValue();
    if (this.materialForm.invalid || materialId === null || quantity === null) {
      this.materialForm.markAllAsTouched();
      return;
    }
    this.submit(this.api.setMaterial(this.request().id, materialId, quantity), 'material', () => {
      this.notifications.success('Кількість матеріалу збережено, склад скориговано.');
      this.reloadMaterials$.next();
    });
  }

  private submit(action$: Observable<unknown>, kind: 'work' | 'material', onSuccess: () => void): void {
    this.error.set(null);
    this.busy.set(kind);
    action$
      .pipe(
        finalize(() => this.busy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          onSuccess();
          this.changed.emit();
        },
        // 403 — заявку призначено на іншого майстра; 409 — заявка не в роботі або бракує матеріалу.
        error: (error: unknown) => this.error.set(describeHttpError(error, 'Не вдалося зберегти.')),
      });
  }
}
