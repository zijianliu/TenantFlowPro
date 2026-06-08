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
exports.RoleService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const tenant_context_1 = require("../../common/context/tenant-context");
const pagination_1 = require("../../common/utils/pagination");
let RoleService = class RoleService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(createRoleDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const existing = await this.prisma.role.findFirst({
            where: { tenantId, name: createRoleDto.name },
        });
        if (existing) {
            throw new common_1.BadRequestException('角色名称已存在');
        }
        return this.prisma.$transaction(async (prisma) => {
            const role = await prisma.role.create({
                data: {
                    tenantId,
                    name: createRoleDto.name,
                    description: createRoleDto.description,
                },
            });
            if (createRoleDto.permissionIds?.length > 0) {
                for (const permissionId of createRoleDto.permissionIds) {
                    await prisma.rolePermission.create({
                        data: {
                            roleId: role.id,
                            permissionId,
                        },
                    });
                }
            }
            return role;
        });
    }
    async findAll(query = {}) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const { page, pageSize, keyword } = query;
        const pagination = (0, pagination_1.parsePagination)(page, pageSize, { defaultPageSize: 100 });
        const where = { tenantId };
        if (keyword) {
            where.name = { contains: keyword };
        }
        const [total, list] = await Promise.all([
            this.prisma.role.count({ where }),
            this.prisma.role.findMany({
                where,
                skip: pagination.skip,
                take: pagination.take,
                include: {
                    rolePermissions: {
                        include: { permission: true },
                    },
                    _count: {
                        select: { userRoles: true, departmentRoles: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
            }),
        ]);
        return { total, list, page: pagination.page, pageSize: pagination.pageSize };
    }
    async findOne(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const role = await this.prisma.role.findFirst({
            where: { id, tenantId },
            include: {
                rolePermissions: {
                    include: { permission: true },
                },
            },
        });
        if (!role) {
            throw new common_1.NotFoundException('角色不存在');
        }
        return role;
    }
    async update(id, updateRoleDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const role = await this.prisma.role.findFirst({
            where: { id, tenantId },
        });
        if (!role) {
            throw new common_1.NotFoundException('角色不存在');
        }
        if (role.isSystem) {
            throw new common_1.ForbiddenException('系统角色不能修改');
        }
        if (updateRoleDto.name && updateRoleDto.name !== role.name) {
            const existing = await this.prisma.role.findFirst({
                where: { tenantId, name: updateRoleDto.name },
            });
            if (existing) {
                throw new common_1.BadRequestException('角色名称已存在');
            }
        }
        return this.prisma.$transaction(async (prisma) => {
            const updateData = { ...updateRoleDto };
            delete updateData.permissionIds;
            const updatedRole = await prisma.role.update({
                where: { id },
                data: updateData,
            });
            if (updateRoleDto.permissionIds !== undefined) {
                await prisma.rolePermission.deleteMany({
                    where: { roleId: id },
                });
                for (const permissionId of updateRoleDto.permissionIds) {
                    await prisma.rolePermission.create({
                        data: {
                            roleId: id,
                            permissionId,
                        },
                    });
                }
            }
            return updatedRole;
        });
    }
    async remove(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const role = await this.prisma.role.findFirst({
            where: { id, tenantId },
        });
        if (!role) {
            throw new common_1.NotFoundException('角色不存在');
        }
        if (role.isSystem) {
            throw new common_1.ForbiddenException('系统角色不能删除');
        }
        const userCount = await this.prisma.userRole.count({
            where: { roleId: id, tenantId },
        });
        if (userCount > 0) {
            throw new common_1.BadRequestException('该角色下还有用户，无法删除');
        }
        return this.prisma.role.delete({
            where: { id },
        });
    }
    async assignRoleToUser(userId, roleId) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const role = await this.prisma.role.findFirst({
            where: { id: roleId, tenantId },
        });
        if (!role) {
            throw new common_1.NotFoundException('角色不存在');
        }
        const user = await this.prisma.user.findFirst({
            where: { id: userId, tenantId },
        });
        if (!user) {
            throw new common_1.NotFoundException('用户不存在');
        }
        const existing = await this.prisma.userRole.findFirst({
            where: { userId, roleId, tenantId },
        });
        if (existing) {
            throw new common_1.BadRequestException('用户已拥有该角色');
        }
        return this.prisma.userRole.create({
            data: {
                userId,
                roleId,
                tenantId,
            },
        });
    }
    async removeRoleFromUser(userId, roleId) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const userRole = await this.prisma.userRole.findFirst({
            where: { userId, roleId, tenantId },
        });
        if (!userRole) {
            throw new common_1.NotFoundException('用户角色不存在');
        }
        return this.prisma.userRole.delete({
            where: { id: userRole.id },
        });
    }
};
exports.RoleService = RoleService;
exports.RoleService = RoleService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RoleService);
//# sourceMappingURL=role.service.js.map