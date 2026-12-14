/** Ролі realm-у kpz у Keycloak (claim roles у маркері доступу). */
export type Role = 'admin' | 'dispatcher' | 'technician';

/** Клієнти, створення й планування заявок, календар майстрів. */
export const DISPATCH_ROLES: readonly Role[] = ['admin', 'dispatcher'];

/** Фіксація виконаних робіт і матеріалів (на сервері — лише призначений майстер або адміністратор). */
export const WORK_ROLES: readonly Role[] = ['admin', 'technician'];

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'адміністратор',
  dispatcher: 'диспетчер',
  technician: 'майстер',
};
