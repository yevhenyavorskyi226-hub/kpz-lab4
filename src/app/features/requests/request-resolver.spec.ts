import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RedirectCommand, RouterStateSnapshot, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { ServiceRequest } from './request';
import { RequestApiService } from './request-api-service';
import { requestResolver } from './request-resolver';

describe('requestResolver', () => {
  const api = { getById: vi.fn() };
  const resolve = (id: string) =>
    TestBed.runInInjectionContext(() =>
      requestResolver({ paramMap: convertToParamMap({ id }) } as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  beforeEach(() => {
    api.getById.mockReset();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: RequestApiService, useValue: api }],
    });
  });

  it('некоректний id не надсилає запит і веде на /not-found', () => {
    const result = resolve('abc') as RedirectCommand;
    expect(result).toBeInstanceOf(RedirectCommand);
    expect(result.redirectTo.toString()).toBe('/not-found');
    expect(api.getById).not.toHaveBeenCalled();
  });

  it('повертає заявку, яку віддав API', async () => {
    api.getById.mockReturnValue(of({ id: 15 } as ServiceRequest));
    const result = await firstValueFrom(resolve('15') as Observable<ServiceRequest>);
    expect(api.getById).toHaveBeenCalledWith(15);
    expect(result).toEqual({ id: 15 });
  });

  it.each([
    [404, '/not-found'],
    [403, '/forbidden'],
  ])('відповідь %i перенаправляє на %s', async (status, url) => {
    api.getById.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
    const result = (await firstValueFrom(resolve('15') as Observable<RedirectCommand>)) as RedirectCommand;
    expect(result.redirectTo.toString()).toBe(url);
  });
});
