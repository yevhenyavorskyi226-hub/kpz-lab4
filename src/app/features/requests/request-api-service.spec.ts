import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CreateRequest } from './request';
import { RequestApiService } from './request-api-service';

describe('RequestApiService (HTTP)', () => {
  let service: RequestApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RequestApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('GET /requests передає лише заповнені фільтри', () => {
    let total = 0;
    service
      .getPage({ search: 'кран', status: 'New', page: 2, pageSize: 15, sortBy: 'scheduledDate', sortDir: 'Desc' })
      .subscribe(page => (total = page.totalCount));

    const req = http.expectOne(r => r.url === '/api/v1/requests');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('search')).toBe('кран');
    expect(req.request.params.get('status')).toBe('New');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.has('priority')).toBe(false);
    expect(req.request.params.has('technicianId')).toBe(false);

    req.flush({ items: [], page: 2, pageSize: 15, totalCount: 31, totalPages: 3, hasNextPage: true, hasPreviousPage: true });
    expect(total).toBe(31);
  });

  it('POST /requests надсилає тіло заявки й повертає створений запис', () => {
    const body: CreateRequest = {
      clientId: 5, addressId: 7, technicianId: null, description: 'Тече кран',
      scheduledDate: '2030-01-10', slotStart: '09:00', slotEnd: '11:00', priority: 'High',
    };
    let createdId = 0;
    service.create(body).subscribe(created => (createdId = created.id));

    const req = http.expectOne('/api/v1/requests');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 42 }, { status: 201, statusText: 'Created' });
    expect(createdId).toBe(42);
  });

  it('PUT і DELETE звертаються до адреси конкретної заявки', () => {
    service.update(42, { description: 'Опис', scheduledDate: '2030-01-10', slotStart: '09:00', slotEnd: '11:00', priority: 'Low' }).subscribe();
    service.delete(42).subscribe();
    service.changeStatus(42, 'InProgress').subscribe();

    expect(http.expectOne({ method: 'PUT', url: '/api/v1/requests/42' }).request.body.priority).toBe('Low');
    http.expectOne({ method: 'DELETE', url: '/api/v1/requests/42' }).flush(null, { status: 204, statusText: 'No Content' });
    expect(http.expectOne({ method: 'PUT', url: '/api/v1/requests/42/status' }).request.body).toEqual({ status: 'InProgress' });
  });

  it('помилку API (409) передає підписнику як HttpErrorResponse', () => {
    let status = 0;
    service.delete(7).subscribe({ error: e => (status = e.status) });
    http.expectOne('/api/v1/requests/7').flush(
      { title: 'Заявку не можна видалити', detail: 'Заявка вже в роботі.' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(status).toBe(409);
  });
});
