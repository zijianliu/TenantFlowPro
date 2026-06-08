export interface TenantContext {
    tenantId: string;
    userId: string;
    isSuperAdmin: boolean;
    permissions: string[];
    roles: string[];
    dataScope: 'self' | 'department' | 'department_and_sub' | 'tenant' | 'all';
    departmentIds: string[];
}
export declare class TenantContextHolder {
    static setContext(context: TenantContext): void;
    static getContext(): TenantContext | null;
    static clear(): void;
    static getTenantId(): string;
    static getUserId(): string;
    static isSuperAdmin(): boolean;
}
