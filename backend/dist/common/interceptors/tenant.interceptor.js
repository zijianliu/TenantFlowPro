"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TenantInterceptor = void 0;
const common_1 = require("@nestjs/common");
const tenant_context_1 = require("../context/tenant-context");
const prisma_service_1 = require("../prisma/prisma.service");
let TenantInterceptor = class TenantInterceptor {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async intercept(context, next) {
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user) {
            return next.handle();
        }
        const headerTenantId = request.headers['x-tenant-id'];
        let tenantId = user.tenantId;
        let isSuperAdmin = user.isSuperAdmin;
        if (isSuperAdmin && headerTenantId) {
            tenantId = headerTenantId;
        }
        const userPermissions = await this.loadUserPermissions(user.userId, tenantId);
        const userRoles = await this.loadUserRoles(user.userId, tenantId);
        const dataScope = await this.calculateDataScope(user, tenantId);
        const departmentIds = await this.getUserDepartmentIds(user.userId, tenantId);
        tenant_context_1.TenantContextHolder.setContext({
            tenantId,
            userId: user.userId,
            isSuperAdmin,
            permissions: userPermissions,
            roles: userRoles,
            dataScope,
            departmentIds,
        });
        request.tenantContext = tenant_context_1.TenantContextHolder.getContext();
        return next.handle();
    }
    async loadUserPermissions(userId, tenantId) {
        const userRoles = await this.prisma.userRole.findMany({
            where: { userId, tenantId },
            include: {
                role: {
                    include: {
                        rolePermissions: {
                            include: { permission: true },
                        },
                    },
                },
            },
        });
        const deptRoles = await this.prisma.departmentRole.findMany({
            where: {
                tenantId,
                department: {
                    userDepartments: {
                        some: { userId },
                    },
                },
            },
            include: {
                role: {
                    include: {
                        rolePermissions: {
                            include: { permission: true },
                        },
                    },
                },
            },
        });
        const allRoles = [...userRoles.map(ur => ur.role), ...deptRoles.map(dr => dr.role)];
        const permissions = new Set();
        for (const role of allRoles) {
            for (const rp of role.rolePermissions) {
                permissions.add(rp.permission.code);
            }
        }
        return Array.from(permissions);
    }
    async loadUserRoles(userId, tenantId) {
        const userRoles = await this.prisma.userRole.findMany({
            where: { userId, tenantId },
            include: { role: true },
        });
        const deptRoles = await this.prisma.departmentRole.findMany({
            where: {
                tenantId,
                department: {
                    userDepartments: {
                        some: { userId },
                    },
                },
            },
            include: { role: true },
        });
        const roles = new Set();
        [...userRoles, ...deptRoles].forEach(ur => roles.add(ur.role.name));
        return Array.from(roles);
    }
    async calculateDataScope(user, tenantId) {
        if (user.isSuperAdmin) {
            return 'all';
        }
        const userRoles = await this.prisma.userRole.findMany({
            where: { userId: user.userId, tenantId },
            include: { role: true },
        });
        const deptRoles = await this.prisma.departmentRole.findMany({
            where: {
                tenantId,
                department: {
                    userDepartments: {
                        some: { userId: user.userId },
                    },
                },
            },
            include: { role: true },
        });
        const allRoles = [...userRoles.map(ur => ur.role), ...deptRoles.map(dr => dr.role)];
        const roleNames = allRoles.map(r => r.name);
        if (roleNames.includes('租户管理员')) {
            return 'tenant';
        }
        const isDeptManager = await this.checkIsDepartmentManager(user.userId, tenantId);
        if (isDeptManager) {
            return 'department_and_sub';
        }
        return 'self';
    }
    async checkIsDepartmentManager(userId, tenantId) {
        const dept = await this.prisma.department.findFirst({
            where: {
                tenantId,
                managerId: userId,
            },
        });
        return !!dept;
    }
    async getUserDepartmentIds(userId, tenantId) {
        const userDepts = await this.prisma.userDepartment.findMany({
            where: { userId, tenantId },
            select: { departmentId: true },
        });
        return userDepts.map(ud => ud.departmentId);
    }
};
exports.TenantInterceptor = TenantInterceptor;
exports.TenantInterceptor = TenantInterceptor = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TenantInterceptor);
//# sourceMappingURL=tenant.interceptor.js.map