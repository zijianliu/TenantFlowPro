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
exports.DepartmentService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const tenant_context_1 = require("../../common/context/tenant-context");
let DepartmentService = class DepartmentService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(createDeptDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        if (createDeptDto.parentId) {
            const parent = await this.prisma.department.findFirst({
                where: { id: createDeptDto.parentId, tenantId },
            });
            if (!parent) {
                throw new common_1.BadRequestException('上级部门不存在');
            }
        }
        return this.prisma.department.create({
            data: {
                tenantId,
                name: createDeptDto.name,
                parentId: createDeptDto.parentId,
                managerId: createDeptDto.managerId,
            },
        });
    }
    async findAll() {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const departments = await this.prisma.department.findMany({
            where: { tenantId },
            include: {
                manager: {
                    select: { id: true, name: true },
                },
                _count: {
                    select: { userDepartments: true },
                },
            },
            orderBy: { createdAt: 'asc' },
        });
        return this.buildDepartmentTree(departments);
    }
    buildDepartmentTree(departments) {
        const map = new Map();
        const roots = [];
        departments.forEach(dept => {
            map.set(dept.id, { ...dept, children: [] });
        });
        departments.forEach(dept => {
            const node = map.get(dept.id);
            if (dept.parentId && map.has(dept.parentId)) {
                map.get(dept.parentId).children.push(node);
            }
            else {
                roots.push(node);
            }
        });
        return roots;
    }
    async findOne(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const department = await this.prisma.department.findFirst({
            where: { id, tenantId },
            include: {
                manager: {
                    select: { id: true, name: true },
                },
                parent: true,
            },
        });
        if (!department) {
            throw new common_1.NotFoundException('部门不存在');
        }
        return department;
    }
    async update(id, updateDeptDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const department = await this.prisma.department.findFirst({
            where: { id, tenantId },
        });
        if (!department) {
            throw new common_1.NotFoundException('部门不存在');
        }
        if (updateDeptDto.parentId === id) {
            throw new common_1.BadRequestException('不能将自己设为上级部门');
        }
        if (updateDeptDto.parentId) {
            const children = await this.getAllChildDepartmentIds(id);
            if (children.includes(updateDeptDto.parentId)) {
                throw new common_1.BadRequestException('不能将下级部门设为上级部门');
            }
        }
        return this.prisma.department.update({
            where: { id },
            data: updateDeptDto,
        });
    }
    async remove(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const department = await this.prisma.department.findFirst({
            where: { id, tenantId },
        });
        if (!department) {
            throw new common_1.NotFoundException('部门不存在');
        }
        const childCount = await this.prisma.department.count({
            where: { parentId: id, tenantId },
        });
        if (childCount > 0) {
            throw new common_1.BadRequestException('该部门下有子部门，无法删除');
        }
        const userCount = await this.prisma.userDepartment.count({
            where: { departmentId: id, tenantId },
        });
        if (userCount > 0) {
            throw new common_1.BadRequestException('该部门下有用户，无法删除');
        }
        return this.prisma.department.delete({
            where: { id },
        });
    }
    async getAllChildDepartmentIds(deptId) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const result = [];
        const stack = [deptId];
        while (stack.length > 0) {
            const currentId = stack.pop();
            const children = await this.prisma.department.findMany({
                where: { parentId: currentId, tenantId },
                select: { id: true },
            });
            for (const child of children) {
                result.push(child.id);
                stack.push(child.id);
            }
        }
        return result;
    }
    async getDepartmentUsers(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const users = await this.prisma.userDepartment.findMany({
            where: { departmentId: id, tenantId },
            include: {
                user: {
                    select: { id: true, name: true, username: true, email: true },
                },
            },
        });
        return users.map(ud => ud.user);
    }
};
exports.DepartmentService = DepartmentService;
exports.DepartmentService = DepartmentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DepartmentService);
//# sourceMappingURL=department.service.js.map