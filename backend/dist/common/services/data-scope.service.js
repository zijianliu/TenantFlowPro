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
exports.DataScopeService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const tenant_context_1 = require("../context/tenant-context");
let DataScopeService = class DataScopeService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getDataScopeFilter(creatorField = 'creatorId') {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        if (!ctx) {
            return {};
        }
        const scope = ctx.dataScope;
        const userId = ctx.userId;
        const tenantId = ctx.tenantId;
        switch (scope) {
            case 'all':
                return {};
            case 'tenant':
                return { tenantId };
            case 'department_and_sub':
                const deptIds = await this.getDepartmentAndSubIds(ctx.departmentIds, tenantId);
                return {
                    tenantId,
                    OR: [
                        { [creatorField]: userId },
                        {
                            creator: {
                                userDepartments: {
                                    some: {
                                        departmentId: { in: deptIds },
                                    },
                                },
                            },
                        },
                    ],
                };
            case 'department':
                return {
                    tenantId,
                    OR: [
                        { [creatorField]: userId },
                        {
                            creator: {
                                userDepartments: {
                                    some: {
                                        departmentId: { in: ctx.departmentIds },
                                    },
                                },
                            },
                        },
                    ],
                };
            case 'self':
            default:
                return {
                    tenantId,
                    [creatorField]: userId,
                };
        }
    }
    async getDepartmentAndSubIds(deptIds, tenantId) {
        const allIds = new Set(deptIds);
        const stack = [...deptIds];
        while (stack.length > 0) {
            const currentId = stack.pop();
            const children = await this.prisma.department.findMany({
                where: { parentId: currentId, tenantId },
                select: { id: true },
            });
            for (const child of children) {
                if (!allIds.has(child.id)) {
                    allIds.add(child.id);
                    stack.push(child.id);
                }
            }
        }
        return Array.from(allIds);
    }
    async canAccessResource(resourceTenantId, resourceCreatorId, resourceDepartmentId) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        if (!ctx) {
            return false;
        }
        if (ctx.isSuperAdmin) {
            return true;
        }
        if (ctx.tenantId !== resourceTenantId) {
            return false;
        }
        const scope = ctx.dataScope;
        switch (scope) {
            case 'all':
            case 'tenant':
                return true;
            case 'self':
                return resourceCreatorId === ctx.userId;
            case 'department':
                if (resourceCreatorId === ctx.userId)
                    return true;
                if (resourceDepartmentId && ctx.departmentIds.includes(resourceDepartmentId)) {
                    return true;
                }
                return false;
            case 'department_and_sub':
                if (resourceCreatorId === ctx.userId)
                    return true;
                const allDeptIds = await this.getDepartmentAndSubIds(ctx.departmentIds, ctx.tenantId);
                if (resourceDepartmentId && allDeptIds.includes(resourceDepartmentId)) {
                    return true;
                }
                return false;
            default:
                return false;
        }
    }
};
exports.DataScopeService = DataScopeService;
exports.DataScopeService = DataScopeService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DataScopeService);
//# sourceMappingURL=data-scope.service.js.map