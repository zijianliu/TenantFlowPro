"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantContextHolder = void 0;
const tenantContextStorage = { current: null };
class TenantContextHolder {
    static setContext(context) {
        tenantContextStorage.current = context;
    }
    static getContext() {
        return tenantContextStorage.current;
    }
    static clear() {
        tenantContextStorage.current = null;
    }
    static getTenantId() {
        const ctx = tenantContextStorage.current;
        if (!ctx) {
            throw new Error('Tenant context not found');
        }
        return ctx.tenantId;
    }
    static getUserId() {
        const ctx = tenantContextStorage.current;
        if (!ctx) {
            throw new Error('Tenant context not found');
        }
        return ctx.userId;
    }
    static isSuperAdmin() {
        const ctx = tenantContextStorage.current;
        return ctx?.isSuperAdmin || false;
    }
}
exports.TenantContextHolder = TenantContextHolder;
//# sourceMappingURL=tenant-context.js.map