import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';

@Injectable()
export class DepartmentService {
  constructor(private prisma: PrismaService) {}

  async create(createDeptDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    if (createDeptDto.parentId) {
      const parent = await this.prisma.department.findFirst({
        where: { id: createDeptDto.parentId, tenantId },
      });
      if (!parent) {
        throw new BadRequestException('上级部门不存在');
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
    const ctx = TenantContextHolder.getContext();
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

  private buildDepartmentTree(departments: any[]): any[] {
    const map = new Map();
    const roots: any[] = [];

    departments.forEach(dept => {
      map.set(dept.id, { ...dept, children: [] });
    });

    departments.forEach(dept => {
      const node = map.get(dept.id);
      if (dept.parentId && map.has(dept.parentId)) {
        map.get(dept.parentId).children.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  }

  async findOne(id: string) {
    const ctx = TenantContextHolder.getContext();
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
      throw new NotFoundException('部门不存在');
    }

    return department;
  }

  async update(id: string, updateDeptDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const department = await this.prisma.department.findFirst({
      where: { id, tenantId },
    });

    if (!department) {
      throw new NotFoundException('部门不存在');
    }

    if (updateDeptDto.parentId === id) {
      throw new BadRequestException('不能将自己设为上级部门');
    }

    if (updateDeptDto.parentId) {
      const children = await this.getAllChildDepartmentIds(id);
      if (children.includes(updateDeptDto.parentId)) {
        throw new BadRequestException('不能将下级部门设为上级部门');
      }
    }

    return this.prisma.department.update({
      where: { id },
      data: updateDeptDto,
    });
  }

  async remove(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const department = await this.prisma.department.findFirst({
      where: { id, tenantId },
    });

    if (!department) {
      throw new NotFoundException('部门不存在');
    }

    const childCount = await this.prisma.department.count({
      where: { parentId: id, tenantId },
    });

    if (childCount > 0) {
      throw new BadRequestException('该部门下有子部门，无法删除');
    }

    const userCount = await this.prisma.userDepartment.count({
      where: { departmentId: id, tenantId },
    });

    if (userCount > 0) {
      throw new BadRequestException('该部门下有用户，无法删除');
    }

    return this.prisma.department.delete({
      where: { id },
    });
  }

  async getAllChildDepartmentIds(deptId: string): Promise<string[]> {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;
    
    const result: string[] = [];
    const stack = [deptId];

    while (stack.length > 0) {
      const currentId = stack.pop()!;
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

  async getDepartmentUsers(id: string) {
    const ctx = TenantContextHolder.getContext();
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
}
