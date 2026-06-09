import { Injectable, BadRequestException, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';
import * as bcrypt from 'bcrypt';
import { parsePagination } from '../../common/utils/pagination';

@Injectable()
export class TenantService {
  constructor(private prisma: PrismaService) {}

  async create(createTenantDto: any) {
    const ctx = TenantContextHolder.getContext();
    
    if (!ctx?.isSuperAdmin) {
      throw new ForbiddenException('只有超级管理员可以创建租户');
    }

    const existingTenant = await this.prisma.tenant.findFirst({
      where: { name: createTenantDto.name },
    });

    if (existingTenant) {
      throw new BadRequestException('租户名称已存在');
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

  async findAll(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    
    if (ctx?.isSuperAdmin) {
      const { page, pageSize, keyword } = query;
      const pagination = parsePagination(page, pageSize);
      
      const where: any = {};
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
    } else {
      const tenant = await this.prisma.tenant.findUnique({
        where: { id: ctx?.tenantId },
      });
      return { total: 1, list: [tenant], page: 1, pageSize: 10 };
    }
  }

  async findOne(id: string) {
    const ctx = TenantContextHolder.getContext();
    
    if (!ctx?.isSuperAdmin && ctx?.tenantId !== id) {
      throw new ForbiddenException('无权访问其他租户信息');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
    });

    if (!tenant) {
      throw new NotFoundException('租户不存在');
    }

    return tenant;
  }

  async update(id: string, updateTenantDto: any) {
    const ctx = TenantContextHolder.getContext();
    
    if (!ctx?.isSuperAdmin && ctx?.tenantId !== id) {
      throw new ForbiddenException('无权修改其他租户信息');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
    });

    if (!tenant) {
      throw new NotFoundException('租户不存在');
    }

    return this.prisma.tenant.update({
      where: { id },
      data: updateTenantDto,
    });
  }

  async remove(id: string) {
    const ctx = TenantContextHolder.getContext();

    if (!ctx?.isSuperAdmin) {
      throw new ForbiddenException('只有超级管理员可以删除租户');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
    });

    if (!tenant) {
      throw new NotFoundException('租户不存在');
    }

    const [userCount, deptCount, roleCount, flowCount, instanceCount] = await Promise.all([
      this.prisma.user.count({ where: { tenantId: id } }),
      this.prisma.department.count({ where: { tenantId: id } }),
      this.prisma.role.count({ where: { tenantId: id } }),
      this.prisma.approvalFlow.count({ where: { tenantId: id } }),
      this.prisma.approvalInstance.count({ where: { tenantId: id } }),
    ]);

    const totalRelations = userCount + deptCount + roleCount + flowCount + instanceCount;
    if (totalRelations > 0) {
      const details: string[] = [];
      if (userCount > 0) details.push(`用户 ${userCount} 个`);
      if (deptCount > 0) details.push(`部门 ${deptCount} 个`);
      if (roleCount > 0) details.push(`角色 ${roleCount} 个`);
      if (flowCount > 0) details.push(`审批流 ${flowCount} 个`);
      if (instanceCount > 0) details.push(`审批实例 ${instanceCount} 个`);
      throw new ConflictException(`该租户下存在关联数据（${details.join('、')}），无法删除`);
    }

    return this.prisma.tenant.delete({
      where: { id },
    });
  }
}
