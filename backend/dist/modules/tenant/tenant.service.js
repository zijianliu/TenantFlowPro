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
exports.TenantService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const tenant_context_1 = require("../../common/context/tenant-context");
const bcrypt = require("bcrypt");
const pagination_1 = require("../../common/utils/pagination");
let TenantService = class TenantService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(createTenantDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        if (!ctx?.isSuperAdmin) {
            throw new common_1.ForbiddenException('只有超级管理员可以创建租户');
        }
        const existingTenant = await this.prisma.tenant.findFirst({
            where: { name: createTenantDto.name },
        });
        if (existingTenant) {
            throw new common_1.BadRequestException('租户名称已存在');
        }
        return this.prisma.$transaction(async (prisma) => {
            const tenant = await prisma.tenant.create({
                data: {
                    name: createTenantDto.name,
                    status: createTenantDto.status || 'active',
                },
            });
            if (createTenantDto.adminUsername && createTenantDto.adminPassword) {
                const hashedPassword = await bcrypt.hash(createTenantDto.adminPassword, 10);
                const adminUser = await prisma.user.create({
                    data: {
                        tenantId: tenant.id,
                        username: createTenantDto.adminUsername,
                        email: createTenantDto.adminEmail || `${createTenantDto.adminUsername}@example.com`,
                        password: hashedPassword,
                        name: createTenantDto.adminName || createTenantDto.adminUsername,
                    },
                });
                const adminRole = await prisma.role.create({
                    data: {
                        tenantId: tenant.id,
                        name: '租户管理员',
                        description: '租户管理员角色，拥有租户内全部权限',
                        isSystem: true,
                    },
                });
                await prisma.userRole.create({
                    data: {
                        userId: adminUser.id,
                        roleId: adminRole.id,
                        tenantId: tenant.id,
                    },
                });
            }
            return tenant;
        });
    }
    async findAll(query = {}) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        if (ctx?.isSuperAdmin) {
            const { page, pageSize, keyword } = query;
            const pagination = (0, pagination_1.parsePagination)(page, pageSize);
            const where = {};
            if (keyword) {
                where.name = { contains: keyword };
            }
            const [total, list] = await Promise.all([
                this.prisma.tenant.count({ where }),
                this.prisma.tenant.findMany({
                    where,
                    skip: pagination.skip,
                    take: pagination.take,
                    orderBy: { createdAt: 'desc' },
                }),
            ]);
            return { total, list, page: pagination.page, pageSize: pagination.pageSize };
        }
        else {
            const tenant = await this.prisma.tenant.findUnique({
                where: { id: ctx?.tenantId },
            });
            return { total: 1, list: [tenant], page: 1, pageSize: 10 };
        }
    }
    async findOne(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        if (!ctx?.isSuperAdmin && ctx?.tenantId !== id) {
            throw new common_1.ForbiddenException('无权访问其他租户信息');
        }
        const tenant = await this.prisma.tenant.findUnique({
            where: { id },
        });
        if (!tenant) {
            throw new common_1.NotFoundException('租户不存在');
        }
        return tenant;
    }
    async update(id, updateTenantDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        if (!ctx?.isSuperAdmin && ctx?.tenantId !== id) {
            throw new common_1.ForbiddenException('无权修改其他租户信息');
        }
        const tenant = await this.prisma.tenant.findUnique({
            where: { id },
        });
        if (!tenant) {
            throw new common_1.NotFoundException('租户不存在');
        }
        return this.prisma.tenant.update({
            where: { id },
            data: updateTenantDto,
        });
    }
    async remove(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        if (!ctx?.isSuperAdmin) {
            throw new common_1.ForbiddenException('只有超级管理员可以删除租户');
        }
        const tenant = await this.prisma.tenant.findUnique({
            where: { id },
        });
        if (!tenant) {
            throw new common_1.NotFoundException('租户不存在');
        }
        return this.prisma.tenant.delete({
            where: { id },
        });
    }
};
exports.TenantService = TenantService;
exports.TenantService = TenantService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], TenantService);
//# sourceMappingURL=tenant.service.js.map