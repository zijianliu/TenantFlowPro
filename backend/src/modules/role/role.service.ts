import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';
import { parsePagination } from '../../common/utils/pagination';

@Injectable()
export class RoleService {
  constructor(private prisma: PrismaService) {}

  async create(createRoleDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const existing = await this.prisma.role.findFirst({
      where: { tenantId, name: createRoleDto.name },
    });

    if (existing) {
      throw new BadRequestException('角色名称已存在');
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
        const validPerms = await prisma.permission.findMany({
          where: { id: { in: createRoleDto.permissionIds } },
          select: { id: true },
        });
        const validIds = [...new Set(validPerms.map(p => p.id))];
        if (validIds.length > 0) {
          await prisma.rolePermission.createMany({
            data: validIds.map(pid => ({
              roleId: role.id,
              permissionId: pid,
            })),
            skipDuplicates: true,
          });
        }
      }

      return role;
    });
  }

  async findAll(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;
    const { page, pageSize, keyword } = query;
    const pagination = parsePagination(page, pageSize, { defaultPageSize: 100 });

    const where: any = { tenantId };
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

  async findOne(id: string) {
    const ctx = TenantContextHolder.getContext();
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
      throw new NotFoundException('角色不存在');
    }

    return role;
  }

  async update(id: string, updateRoleDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const role = await this.prisma.role.findFirst({
      where: { id, tenantId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    if (role.isSystem) {
      throw new ForbiddenException('系统角色不能修改');
    }

    if (updateRoleDto.name && updateRoleDto.name !== role.name) {
      const existing = await this.prisma.role.findFirst({
        where: { tenantId, name: updateRoleDto.name },
      });
      if (existing) {
        throw new BadRequestException('角色名称已存在');
      }
    }

    return this.prisma.$transaction(async (prisma) => {
      const updateData: any = { ...updateRoleDto };
      delete updateData.permissionIds;

      const updatedRole = await prisma.role.update({
        where: { id },
        data: updateData,
      });

      if (updateRoleDto.permissionIds !== undefined) {
        await prisma.rolePermission.deleteMany({
          where: { roleId: id },
        });

        const validPerms = await prisma.permission.findMany({
          where: { id: { in: updateRoleDto.permissionIds } },
          select: { id: true },
        });
        const validIds = [...new Set(validPerms.map(p => p.id))];
        if (validIds.length > 0) {
          await prisma.rolePermission.createMany({
            data: validIds.map(pid => ({
              roleId: id,
              permissionId: pid,
            })),
            skipDuplicates: true,
          });
        }
      }

      return updatedRole;
    });
  }

  async remove(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const role = await this.prisma.role.findFirst({
      where: { id, tenantId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    if (role.isSystem) {
      throw new ForbiddenException('系统角色不能删除');
    }

    const userCount = await this.prisma.userRole.count({
      where: { roleId: id, tenantId },
    });

    if (userCount > 0) {
      throw new BadRequestException('该角色下还有用户，无法删除');
    }

    return this.prisma.role.delete({
      where: { id },
    });
  }

  async assignRoleToUser(userId: string, roleId: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const role = await this.prisma.role.findFirst({
      where: { id: roleId, tenantId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    const user = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const existing = await this.prisma.userRole.findFirst({
      where: { userId, roleId, tenantId },
    });

    if (existing) {
      throw new BadRequestException('用户已拥有该角色');
    }

    return this.prisma.userRole.create({
      data: {
        userId,
        roleId,
        tenantId,
      },
    });
  }

  async removeRoleFromUser(userId: string, roleId: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const userRole = await this.prisma.userRole.findFirst({
      where: { userId, roleId, tenantId },
    });

    if (!userRole) {
      throw new NotFoundException('用户角色不存在');
    }

    return this.prisma.userRole.delete({
      where: { id: userRole.id },
    });
  }
}
