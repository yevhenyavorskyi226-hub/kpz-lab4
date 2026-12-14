export type RequestStatus = 'New' | 'Assigned' | 'InProgress' | 'Completed' | 'Cancelled';
export type RequestPriority = 'Low' | 'Normal' | 'High' | 'Urgent';

export const REQUEST_STATUSES: readonly RequestStatus[] = ['New', 'Assigned', 'InProgress', 'Completed', 'Cancelled'];
export const REQUEST_PRIORITIES: readonly RequestPriority[] = ['Low', 'Normal', 'High', 'Urgent'];

/** Рядок списку заявок (RequestListItemDto). */
export interface RequestListItem {
  id: number;
  scheduledDate: string;
  slotStart: string;
  slotEnd: string;
  status: RequestStatus;
  priority: RequestPriority;
  clientName: string;
  address: string;
  technicianName: string | null;
  totalAmount: number;
}

export interface WorkItem {
  id: number;
  description: string;
  price: number;
}

export interface RequestMaterial {
  materialId: number;
  code: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

/** Заявка з роботами й матеріалами (RequestDto). */
export interface ServiceRequest {
  id: number;
  clientId: number;
  clientName: string;
  clientPhone: string;
  addressId: number;
  address: string;
  technicianId: number | null;
  technicianName: string | null;
  description: string;
  createdAt: string;
  scheduledDate: string;
  slotStart: string;
  slotEnd: string;
  status: RequestStatus;
  priority: RequestPriority;
  totalAmount: number;
  workItems: WorkItem[];
  materials: RequestMaterial[];
}

/** Поля, які диспетчер змінює через PUT. */
export interface UpdateRequest {
  description: string;
  scheduledDate: string;
  slotStart: string;
  slotEnd: string;
  priority: RequestPriority;
}

export interface CreateRequest extends UpdateRequest {
  clientId: number;
  addressId: number;
  technicianId: number | null;
}

export type RequestSortField = 'id' | 'scheduledDate' | 'priority' | 'totalAmount';

/** Фільтри, сортування й пагінація списку — ті самі назви, що й у RequestQuery API. */
export interface RequestQuery {
  search?: string;
  status?: RequestStatus;
  priority?: RequestPriority;
  technicianId?: number;
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
  sortBy: RequestSortField;
  sortDir: 'Asc' | 'Desc';
}

/** Заявку можна редагувати, поки її не закрито. */
export function isOpen(status: RequestStatus): boolean {
  return status !== 'Completed' && status !== 'Cancelled';
}
