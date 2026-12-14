import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, filter, of, startWith, switchMap, tap } from 'rxjs';
import { describeHttpError } from '../../../core/http/api-error';
import { ScheduleItem } from '../../../core/reference/reference';
import { ReferenceApiService } from '../../../core/reference/reference-api-service';
import { addDays, shortTime, todayIso } from '../../../shared/dates';
import { LoadState } from '../../../shared/load-state/load-state';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

const DAYS = 7;

/** Тижневий календар виїздів обраного майстра (для диспетчера й адміністратора). */
@Component({
  selector: 'app-schedule-page',
  imports: [DatePipe, RouterLink, LoadState, StatusBadge],
  templateUrl: './schedule-page.html',
  styleUrl: './schedule-page.css',
})
export class SchedulePage {
  private readonly reference = inject(ReferenceApiService);

  protected readonly shortTime = shortTime;
  protected readonly today = todayIso();

  protected readonly technicians = toSignal(
    this.reference.activeTechnicians().pipe(
      tap(list => {
        if (list.length > 0 && this.technicianId() === null) {
          this.technicianId.set(list[0].id);
        }
      }),
      catchError((e: unknown) => {
        this.error.set(describeHttpError(e, 'Не вдалося завантажити майстрів.'));
        return of([]);
      }),
    ),
    { initialValue: [] },
  );

  protected readonly technicianId = signal<number | null>(null);
  protected readonly weekStart = signal(this.today);
  protected readonly weekEnd = computed(() => addDays(this.weekStart(), DAYS - 1));

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  private readonly items = signal<ScheduleItem[] | null>(null);
  private readonly retry$ = new Subject<void>();

  /** Виїзди, згруповані за днями тижня (порожні дні теж показуються). */
  protected readonly days = computed(() => {
    const items = this.items() ?? [];
    return Array.from({ length: DAYS }, (_, i) => {
      const date = addDays(this.weekStart(), i);
      return { date, items: items.filter(item => item.scheduledDate === date) };
    });
  });
  protected readonly visitCount = computed(() => this.items()?.length ?? 0);

  constructor() {
    combineLatest([toObservable(this.technicianId), toObservable(this.weekStart), this.retry$.pipe(startWith(undefined))])
      .pipe(
        filter((args): args is [number, string, undefined] => args[0] !== null),
        tap(() => {
          this.loading.set(true);
          this.error.set(null);
        }),
        switchMap(([technicianId, from]) =>
          this.reference.technicianSchedule(technicianId, from, addDays(from, DAYS - 1)).pipe(
            catchError((e: unknown) => {
              this.error.set(describeHttpError(e, 'Не вдалося завантажити календар.'));
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(items => {
        this.loading.set(false);
        this.items.set(items);
      });
  }

  selectTechnician(value: string): void {
    this.technicianId.set(value ? Number(value) : null);
  }

  shiftWeek(weeks: number): void {
    this.weekStart.update(start => addDays(start, weeks * DAYS));
  }

  resetWeek(): void {
    this.weekStart.set(this.today);
  }

  reload(): void {
    this.retry$.next();
  }
}
