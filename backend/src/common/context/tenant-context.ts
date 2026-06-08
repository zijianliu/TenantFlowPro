export interface TenantContext {
  tenantId: string;
  userId: string;
  isSuperAdmin: boolean;
  permissions: string[];
  roles: string[];
  dataScope: 'self' | 'department' | 'department_and_sub' | 'tenant' | 'all';
  departmentIds: string[];
}

const tenantContextStorage: { current: TenantContext | null } = { current: null };

export class TenantContextHolder {
  static setContext(context: TenantContext) {
    tenantContextStorage.current = context;
  }

  static getContext(): TenantContext | null {
    return tenantContextStorage.current;
  }

  static clear() {
    tenantContextStorage.current = null;
  }

  static getTenantId(): string {
    const ctx = tenantContextStorage.current;
    if (!ctx) {
      throw new Error('Tenant context not found');
    }
    return ctx.tenantId;
  }

  static getUserId(): string {
    const ctx = tenantContextStorage.current;
    if (!ctx) {
      throw new Error('Tenant context not found');
    }
    return ctx.userId;
  }

  static isSuperAdmin(): boolean {
    const ctx = tenantContextStorage.current;
    return ctx?.isSuperAdmin || false;
  }
}
