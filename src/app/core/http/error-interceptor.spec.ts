import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { FakeAuthService } from '../../../testing/fake-auth';
import { AuthService } from '../auth/auth-service';
import { errorInterceptor } from './error-interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: FakeAuthService;
  let router: Router;

  beforeEach(() => {
    auth = new FakeAuthService();
    auth.signIn(['technician']);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  it('після 401 очищає сесію, веде на /login і передає помилку далі', () => {
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    let status = 0;
    http.get('/api/v1/requests').subscribe({ error: e => (status = e.status) });
    controller.expectOne('/api/v1/requests').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.clearSession).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login'], expect.objectContaining({ queryParams: expect.any(Object) }));
    expect(status).toBe(401);
  });

  it('інші помилки (409) не чіпає', () => {
    let status = 0;
    http.get('/api/v1/requests').subscribe({ error: e => (status = e.status) });
    controller.expectOne('/api/v1/requests').flush(null, { status: 409, statusText: 'Conflict' });
    expect(auth.clearSession).not.toHaveBeenCalled();
    expect(status).toBe(409);
  });
});
