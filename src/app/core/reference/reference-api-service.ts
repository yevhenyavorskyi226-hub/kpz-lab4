import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult, toHttpParams } from '../http/paged-result';
import { Address, ClientListItem, Material, ScheduleItem, Technician } from './reference';

/**
 * Доступ до довідників API. Сервіс у core, бо довідники потрібні кільком розділам
 * (заявки й календар), а features не повинні залежати одна від одної.
 */
@Service()
export class ReferenceApiService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  /** Активні майстри (до 100 — у сервісі їх одиниці). */
  activeTechnicians(): Observable<Technician[]> {
    return this.http
      .get<PagedResult<Technician>>(`${this.url}/technicians`, {
        params: { isActive: true, pageSize: 100, sortBy: 'fullName' },
      })
      .pipe(map(page => page.items));
  }

  /** Пошук клієнтів за частиною ПІБ або телефону (доступно диспетчеру й адміністратору). */
  searchClients(search: string): Observable<ClientListItem[]> {
    return this.http
      .get<PagedResult<ClientListItem>>(`${this.url}/clients`, {
        params: toHttpParams({ search: search.trim(), pageSize: 20, sortBy: 'fullName' }),
      })
      .pipe(map(page => page.items));
  }

  clientAddresses(clientId: number): Observable<Address[]> {
    return this.http.get<Address[]>(`${this.url}/clients/${clientId}/addresses`);
  }

  materials(): Observable<Material[]> {
    return this.http
      .get<PagedResult<Material>>(`${this.url}/materials`, { params: { pageSize: 100, sortBy: 'name' } })
      .pipe(map(page => page.items));
  }

  /** Календар виїздів майстра за період (API обмежує його 62 днями). */
  technicianSchedule(technicianId: number, from: string, to: string): Observable<ScheduleItem[]> {
    return this.http.get<ScheduleItem[]>(`${this.url}/technicians/${technicianId}/schedule`, {
      params: { from, to },
    });
  }
}
