import { ParamMap, Params } from '@angular/router';
import { isIsoDate } from '../../../shared/dates';
import { REQUEST_PRIORITIES, REQUEST_STATUSES, RequestPriority, RequestQuery, RequestSortField, RequestStatus } from '../request';

const SORT_FIELDS: readonly RequestSortField[] = ['id', 'scheduledDate', 'priority', 'totalAmount'];
export const PAGE_SIZE = 15;
export const DEFAULT_SORT: Pick<RequestQuery, 'sortBy' | 'sortDir'> = { sortBy: 'scheduledDate', sortDir: 'Desc' };

/**
 * Query-параметри URL → запит до API. Некоректні значення (?status=abc, ?page=-1)
 * відкидаються, а не надсилаються на сервер.
 */
export function parseRequestQuery(params: ParamMap): RequestQuery {
  const status = params.get('status') as RequestStatus | null;
  const priority = params.get('priority') as RequestPriority | null;
  const technicianId = Number(params.get('technicianId'));
  const page = Number(params.get('page'));
  const sortBy = params.get('sortBy') as RequestSortField | null;
  const sortDir = params.get('sortDir');
  const from = params.get('from');
  const to = params.get('to');

  return {
    search: params.get('search')?.trim() || undefined,
    status: status && REQUEST_STATUSES.includes(status) ? status : undefined,
    priority: priority && REQUEST_PRIORITIES.includes(priority) ? priority : undefined,
    technicianId: Number.isInteger(technicianId) && technicianId > 0 ? technicianId : undefined,
    from: isIsoDate(from) ? from : undefined,
    to: isIsoDate(to) ? to : undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZE,
    sortBy: sortBy && SORT_FIELDS.includes(sortBy) ? sortBy : DEFAULT_SORT.sortBy,
    sortDir: sortDir === 'Asc' || sortDir === 'Desc' ? sortDir : DEFAULT_SORT.sortDir,
  };
}

/** Запит → query-параметри. Значення за замовчуванням не пишуться, щоб адреса лишалася короткою. */
export function toQueryParams(query: RequestQuery): Params {
  const isDefaultSort = query.sortBy === DEFAULT_SORT.sortBy && query.sortDir === DEFAULT_SORT.sortDir;
  return {
    search: query.search || null,
    status: query.status ?? null,
    priority: query.priority ?? null,
    technicianId: query.technicianId ?? null,
    from: query.from ?? null,
    to: query.to ?? null,
    page: query.page > 1 ? query.page : null,
    sortBy: isDefaultSort ? null : query.sortBy,
    sortDir: isDefaultSort ? null : query.sortDir,
  };
}
