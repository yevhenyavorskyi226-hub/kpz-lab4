import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FakeAuthService } from '../../../testing/fake-auth';
import { AuthService } from '../auth/auth-service';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: FakeAuthService;

  beforeEach(() => {
    auth = new FakeAuthService();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('додає Bearer-маркер до запитів на API', () => {
    auth.signIn(['dispatcher'], 'abc.def.ghi');
    http.get('/api/v1/requests').subscribe();
    const req = controller.expectOne('/api/v1/requests');
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  it('не надсилає маркер стороннім адресам (Keycloak)', () => {
    auth.signIn(['dispatcher']);
    http.post('http://localhost:8080/realms/kpz/protocol/openid-connect/token', {}).subscribe();
    const req = controller.expectOne(r => r.url.startsWith('http://localhost:8080'));
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('без входу запит іде без заголовка', () => {
    http.get('/api/v1/requests').subscribe();
    expect(controller.expectOne('/api/v1/requests').request.headers.has('Authorization')).toBe(false);
  });
});
