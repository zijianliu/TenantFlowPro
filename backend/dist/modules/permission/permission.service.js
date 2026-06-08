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
exports.PermissionService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const tenant_context_1 = require("../../common/context/tenant-context");
let PermissionService = class PermissionService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findAll(query = {}) {
        const { module, type } = query;
        const where = {};
        if (module) {
            where.module = module;
        }
        if (type) {
            where.type = type;
        }
        const permissions = await this.prisma.permission.findMany({
            where,
            orderBy: [{ module: 'asc' }, { code: 'asc' }],
        });
        return this.groupByModule(permissions);
    }
    groupByModule(permissions) {
        const modules = {};
        permissions.forEach(perm => {
            if (!modules[perm.module]) {
                modules[perm.module] = {
                    module: perm.module,
                    permissions: [],
                };
            }
            modules[perm.module].permissions.push(perm);
        });
        return Object.values(modules);
    }
    async getAllPermissions() {
        return this.prisma.permission.findMany({
            orderBy: [{ module: 'asc' }, { code: 'asc' }],
        });
    }
    async syncDefaultPermissions() {
        const defaultPermissions = [
            { code: 'tenant:manage', name: '租户管理', type: 'menu', module: 'system' },
            { code: 'tenant:view', name: '查看租户', type: 'api', module: 'system' },
            { code: 'user:manage', name: '用户管理', type: 'menu', module: 'system' },
            { code: 'user:view', name: '查看用户', type: 'api', module: 'system' },
            { code: 'user:create', name: '创建用户', type: 'api', module: 'system' },
            { code: 'user:update', name: '编辑用户', type: 'api', module: 'system' },
            { code: 'user:delete', name: '删除用户', type: 'api', module: 'system' },
            { code: 'department:manage', name: '部门管理', type: 'menu', module: 'system' },
            { code: 'department:view', name: '查看部门', type: 'api', module: 'system' },
            { code: 'role:manage', name: '角色管理', type: 'menu', module: 'system' },
            { code: 'role:view', name: '查看角色', type: 'api', module: 'system' },
            { code: 'role:create', name: '创建角色', type: 'api', module: 'system' },
            { code: 'role:update', name: '编辑角色', type: 'api', module: 'system' },
            { code: 'role:delete', name: '删除角色', type: 'api', module: 'system' },
            { code: 'permission:view', name: '查看权限', type: 'api', module: 'system' },
            { code: 'approval:flow:manage', name: '审批流管理', type: 'menu', module: 'approval' },
            { code: 'approval:flow:view', name: '查看审批流', type: 'api', module: 'approval' },
            { code: 'approval:flow:create', name: '创建审批流', type: 'api', module: 'approval' },
            { code: 'approval:flow:update', name: '编辑审批流', type: 'api', module: 'approval' },
            { code: 'approval:flow:delete', name: '删除审批流', type: 'api', module: 'approval' },
            { code: 'approval:apply', name: '提交申请', type: 'api', module: 'approval' },
            { code: 'approval:approve', name: '审批操作', type: 'api', module: 'approval' },
            { code: 'approval:my:apply', name: '我的申请', type: 'menu', module: 'approval' },
            { code: 'approval:my:todo', name: '待我审批', type: 'menu', module: 'approval' },
            { code: 'audit:view', name: '查看审计日志', type: 'menu', module: 'audit' },
        ];
        for (const perm of defaultPermissions) {
            await this.prisma.permission.upsert({
                where: { code: perm.code },
                update: { name: perm.name, type: perm.type, module: perm.module },
                create: perm,
            });
        }
        return { message: '权限同步完成', count: defaultPermissions.length };
    }
    async getUserPermissions(userId) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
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
};
exports.PermissionService = PermissionService;
exports.PermissionService = PermissionService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], PermissionService);
//# sourceMappingURL=permission.service.js.map