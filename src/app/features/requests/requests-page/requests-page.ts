import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, debounceTime, map, of, startWith, switchMap, tap } from 'rxjs';
import { AuthService } from '../../../core/auth/auth-service';
import { HasRole } from '../../../core/auth/has-role';
import { DISPATCH_ROLES } from '../../../core/auth/roles';
import { describeHttpError } from '../../../core/http/api-error';
import { PagedResult } from '../../../core/http/paged-result';
import { ReferenceApiService } from '../../../core/reference/reference-api-service';
import { shortTime, todayIso } from '../../../shared/dates';
import { LoadState } from '../../../shared/load-state/load-state';
import { Pager } from '../../../shared/pager/pager';
import { RequestLabelPipe } from '../../../shared/request-label-pipe';
import { StatusBadge } from '../../../shared/status-badge/status-badge';
import {
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  RequestListItem,
  RequestPriority,
  RequestQuery,
  RequestSortField,
  RequestStatus,
  isOpen,
} from '../request';
import { RequestApiService } from '../request-api-service';
import { parseRequestQuery, toQueryParams } from './request-query-params';

/**
 * Список заявок. Власник стану фільтрів — адреса сторінки (query-параметри): її можна
 * зберегти в закладках чи надіслати колезі, а кнопка «Назад» повертає попередні фільтри.
 * Форма фільтрів лише змінює адресу, а дані завантажуються у відповідь на її зміну.
 */
@Component({
  selector: 'app-requests-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, CurrencyPipe, HasRole, LoadState, Pager, StatusBadge, RequestLabelPipe],
  templateUrl: './requests-page.html',
  styleUrl: './requests-page.css',
})
export class RequestsPage {
  private readonly api = inject(RequestApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  protected readonly statuses = REQUEST_STATUSES;
  protected readonly priorities = REQUEST_PRIORITIES;
  protected readonly dispatchRoles = DISPATCH_ROLES;
  protected readonly shortTime = shortTime;
  protected readonly today = todayIso();

  /** Майстер бачить лише власні заявки (це обмежує API), тому фільтр за майстром йому не потрібен. */
  protected readonly canDispatch = computed(() => this.auth.hasAnyRole(DISPATCH_ROLES));

  /** Довідник майстрів для фільтра — завантажується один раз і лише для диспетчера. */
  protected readonly technicians = toSignal(
    this.auth.hasAnyRole(DISPATCH_ROLES)
      ? inject(ReferenceApiService).activeTechnicians().pipe(catchError(() => of([])))
      : of([]),
    { initialValue: [] },
  );

  private readonly query$ = this.route.queryParamMap.pipe(map(parseRequestQuery));
  protected readonly query = toSignal(this.query$, { requireSync: true });

  protected readonly filters = inject(NonNullableFormBuilder).group({
    search: [''],
    status: [''],
    priority: [''],
    technicianId: [''],
    from: [''],
    to: [''],
  });

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly page = signal<PagedResult<RequestListItem> | null>(null);
  protected readonly isEmpty = computed(() => (this.page()?.items.length ?? 0) === 0);
  protected readonly hasFilters = computed(() => {
    const q = this.query();
    return !!(q.search || q.status || q.priority || q.technicianId || q.from || q.to);
  });

  private readonly retry$ = new Subject<void>();

  constructor() {
    // URL → форма (зокрема після «Назад»). emitEvent: false — щоб не запустити зворотний перехід.
    this.query$.pipe(takeUntilDestroyed()).subscribe(q =>
      this.filters.setValue(
        {
          search: q.search ?? '',
          status: q.status ?? '',
          priority: q.priority ?? '',
          technicianId: q.technicianId ? String(q.technicianId) : '',
          from: q.from ?? '',
          to: q.to ?? '',
        },
        { emitEvent: false },
      ),
    );

    // Форма → URL. debounceTime: під час введення пошуку запит іде після паузи, а не після кожної літери.
    this.filters.valueChanges.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => {
      const v = this.filters.getRawValue();
      this.navigate({
        ...this.query(),
        search: v.search.trim() || undefined,
        status: (v.status || undefined) as RequestStatus | undefined,
        priority: (v.priority || undefined) as RequestPriority | undefined,
        technicianId: v.technicianId ? Number(v.technicianId) : undefined,
        from: v.from || undefined,
        to: v.to || undefined,
        page: 1,
      });
    });

    // URL (+ кнопка «Спробувати ще раз») → дані. switchMap скасовує застарілий запит,
    // якщо фільтр змінився раніше, ніж прийшла відповідь; catchError — всередині, щоб потік не завершився.
    combineLatest([this.query$, this.retry$.pipe(startWith(undefined))])
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(([query]) =>
          this.api.getPage(query).pipe(
            catchError((err: unknown) => {
              this.error.set(describeHttpError(err, 'Не вдалося завантажити заявки.'));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(page => {
        this.loading.set(false);
        if (page) {
          this.page.set(page);
        }
      });
  }

  reload(): void {
    this.retry$.next();
  }

  goToPage(page: number): void {
    this.navigate({ ...this.query(), page });
  }

  sortBy(field: RequestSortField): void {
    const q = this.query();
    const sortDir = q.sortBy === field && q.sortDir === 'Desc' ? 'Asc' : 'Desc';
    this.navigate({ ...q, sortBy: field, sortDir, page: 1 });
  }

  ariaSort(field: RequestSortField): 'ascending' | 'descending' | null {
    const q = this.query();
    return q.sortBy !== field ? null : q.sortDir === 'Asc' ? 'ascending' : 'descending';
  }

  sortIcon(field: RequestSortField): string {
    const sort = this.ariaSort(field);
    return sort === 'ascending' ? '▲' : sort === 'descending' ? '▼' : '';
  }

  resetFilters(): void {
    this.navigate({ page: 1, pageSize: this.query().pageSize, sortBy: this.query().sortBy, sortDir: this.query().sortDir });
  }

  /** Виїзд запланований на минулу дату, а заявку досі не закрито. */
  isOverdue(item: RequestListItem): boolean {
    return isOpen(item.status) && item.scheduledDate < this.today;
  }

  private navigate(query: RequestQuery): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: toQueryParams(query) });
  }
}
