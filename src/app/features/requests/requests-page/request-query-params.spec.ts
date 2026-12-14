import { convertToParamMap } from '@angular/router';
import { parseRequestQuery, toQueryParams } from './request-query-params';

describe('request-query-params', () => {
  it('відкидає некоректні значення з адреси замість надсилати їх на сервер', () => {
    const query = parseRequestQuery(
      convertToParamMap({ status: 'Hacked', page: '-3', technicianId: 'abc', from: '15.12.2026', sortBy: 'password' }),
    );
    expect(query.status).toBeUndefined();
    expect(query.page).toBe(1);
    expect(query.technicianId).toBeUndefined();
    expect(query.from).toBeUndefined();
    expect(query.sortBy).toBe('scheduledDate');
  });

  it('прямий і зворотний перетворювачі узгоджені, а значення за замовчуванням не пишуться в URL', () => {
    const query = parseRequestQuery(convertToParamMap({ search: 'кран', status: 'New', page: '3' }));
    const params = toQueryParams(query);
    expect(params).toMatchObject({ search: 'кран', status: 'New', page: 3, sortBy: null, sortDir: null });
    expect(parseRequestQuery(convertToParamMap(Object.fromEntries(Object.entries(params).filter(([, v]) => v !== null))))).toEqual(query);
  });
});
