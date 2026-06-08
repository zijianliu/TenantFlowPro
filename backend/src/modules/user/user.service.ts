import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';
import * as bcrypt from 'bcrypt';
import { parsePagination } from '../../common/utils/pagination';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const existingUser = await this.prisma.user.findFirst({
      where: {
        tenantId,
        OR: [
          { username: createUserDto.username },
          { email: createUserDto.email },
        ],
      },
    });

    if (existingUser) {
      throw new BadRequestException('用户名或邮箱已存在');
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password || '123456', 10);

    return this.prisma.$transaction(async (prisma) => {
      const user = await prisma.user.create({
        data: {
          tenantId,
          username: createUserDto.username,
          email: createUserDto.email,
          password: hashedPassword,
          name: createUserDto.name,
          status: createUserDto.status || 'active',
        },
      });

      if (createUserDto.departmentIds?.length > 0) {
        for (let i = 0; i < createUserDto.departmentIds.length; i++) {
          await prisma.userDepartment.create({
            data: {
              userId: user.id,
              departmentId: createUserDto.departmentIds[i],
              tenantId,
              isPrimary: i === 0,
            },
          });
        }
      }

      if (createUserDto.roleIds?.length > 0) {
        for (const roleId of createUserDto.roleIds) {
          await prisma.userRole.create({
            data: {
              userId: user.id,
              roleId,
              tenantId,
            },
          });
        }
      }

      return user;
    });
  }

  async findAll(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;
    const { page, pageSize, keyword, departmentId } = query;
    const pagination = parsePagination(page, pageSize);

    const where: any = { tenantId };
    
    if (keyword) {
      where.OR = [
        { username: { contains: keyword } },
        { name: { contains: keyword } },
        { email: { contains: keyword } },
      ];
    }

    if (departmentId) {
      where.userDepartments = {
        some: { departmentId },
      };
    }

    const [total, list] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        include: {
          userDepartments: {
            include: { department: true },
          },
          userRoles: {
            include: { role: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      total,
      list: list.map((user: any) => ({
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        status: user.status,
        isSuperAdmin: user.isSuperAdmin,
        createdAt: user.createdAt,
        departments: user.userDepartments.map((ud: any) => ud.department),
        roles: user.userRoles.map((ur: any) => ur.role),
      })),
      page: pagination.page,
      pageSize: pagination.pageSize,
    };
  }

  async findOne(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const user = await this.prisma.user.findFirst({
      where: { id, tenantId },
      include: {
        userDepartments: {
          include: { department: true },
        },
        userRoles: {
          include: { role: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      status: user.status,
      isSuperAdmin: user.isSuperAdmin,
      createdAt: user.createdAt,
      departments: user.userDepartments.map((ud: any) => ud.department),
      roles: user.userRoles.map((ur: any) => ur.role),
    };
  }

  async update(id: string, updateUserDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const user = await this.prisma.user.findFirst({
      where: { id, tenantId },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (updateUserDto.username && updateUserDto.username !== user.username) {
      const existing = await this.prisma.user.findFirst({
        where: { tenantId, username: updateUserDto.username },
      });
      if (existing) {
        throw new BadRequestException('用户名已存在');
      }
    }

    return this.prisma.$transaction(async (prisma) => {
      const updateData: any = { ...updateUserDto };
      delete updateData.departmentIds;
      delete updateData.roleIds;
      delete updateData.password;

      if (updateUserDto.password) {
        updateData.password = await bcrypt.hash(updateUserDto.password, 10);
      }

      const updatedUser = await prisma.user.update({
        where: { id },
        data: updateData,
      });

      if (updateUserDto.departmentIds !== undefined) {
        await prisma.userDepartment.deleteMany({
          where: { userId: id, tenantId },
        });

        for (let i = 0; i < updateUserDto.departmentIds.length; i++) {
          await prisma.userDepartment.create({
            data: {
              userId: id,
              departmentId: updateUserDto.departmentIds[i],
              tenantId,
              isPrimary: i === 0,
            },
          });
        }
      }

      if (updateUserDto.roleIds !== undefined) {
        await prisma.userRole.deleteMany({
          where: { userId: id, tenantId },
        });

        for (const roleId of updateUserDto.roleIds) {
          await prisma.userRole.create({
            data: {
              userId: id,
              roleId,
              tenantId,
            },
          });
        }
      }

      return updatedUser;
    });
  }

  async remove(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const user = await this.prisma.user.findFirst({
      where: { id, tenantId },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    if (user.isSuperAdmin) {
      throw new BadRequestException('不能删除超级管理员');
    }

    return this.prisma.user.delete({
      where: { id },
    });
  }

  async getUserPermissions(userId: string) {
    const ctx = TenantContextHolder.getContext();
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
    const permissions = new Set<string>();

    for (const role of allRoles) {
      for (const rp of role.rolePermissions) {
        permissions.add(rp.permission.code);
      }
    }

    return Array.from(permissions);
  }
}
