/** Довідники, спільні для кількох розділів: майстри, клієнти з адресами, матеріали. */
export interface Technician {
  id: number;
  fullName: string;
  phone: string;
  specialization: string;
  isActive: boolean;
  hasAccount: boolean;
}

export interface ClientListItem {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  addressCount: number;
  requestCount: number;
}

export interface Address {
  id: number;
  city: string;
  street: string;
  building: string;
  apartment: string | null;
}

export interface Material {
  id: number;
  code: string;
  name: string;
  unit: string;
  unitPrice: number;
  stockQuantity: number;
}

export interface ScheduleItem {
  requestId: number;
  scheduledDate: string;
  slotStart: string;
  slotEnd: string;
  status: string;
  priority: string;
  clientName: string;
  address: string;
}

export function formatAddress(address: Address): string {
  const apartment = address.apartment ? `, кв. ${address.apartment}` : '';
  return `${address.city}, ${address.street}, ${address.building}${apartment}`;
}
