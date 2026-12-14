import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResult, toHttpParams } from '../../core/http/paged-result';
import {
  CreateRequest,
  RequestListItem,
  RequestQuery,
  RequestStatus,
  ServiceRequest,
  UpdateRequest,
  WorkItem,
} from './request';

/** Доступ до ресурсу /requests API лабораторної №3. Компоненти не знають адрес і формату запитів. */
@Service()
export class RequestApiService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/requests`;

  getPage(query: RequestQuery): Observable<PagedResult<RequestListItem>> {
    return this.http.get<PagedResult<RequestListItem>>(this.url, { params: toHttpParams(query) });
  }

  getById(id: number): Observable<ServiceRequest> {
    return this.http.get<ServiceRequest>(`${this.url}/${id}`);
  }

  create(request: CreateRequest): Observable<ServiceRequest> {
    return this.http.post<ServiceRequest>(this.url, request);
  }

  update(id: number, request: UpdateRequest): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  assignTechnician(id: number, technicianId: number | null): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/technician`, { technicianId });
  }

  changeStatus(id: number, status: RequestStatus): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/status`, { status });
  }

  addWorkItem(id: number, work: Omit<WorkItem, 'id'>): Observable<WorkItem> {
    return this.http.post<WorkItem>(`${this.url}/${id}/work-items`, work);
  }

  /** PUT задає підсумкову кількість, тож повтор запиту не списує матеріал зі складу вдруге. */
  setMaterial(id: number, materialId: number, quantity: number): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}/materials/${materialId}`, { quantity });
  }
}
