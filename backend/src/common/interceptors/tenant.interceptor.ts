import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ForbiddenException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { TenantContextHolder } from '../context/tenant-context';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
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

    TenantContextHolder.setContext({
      tenantId,
      userId: user.userId,
      isSuperAdmin,
      permissions: userPermissions,
      roles: userRoles,
      dataScope,
      departmentIds,
    });

    request.tenantContext = TenantContextHolder.getContext();

    return next.handle();
  }

  private async loadUserPermissions(userId: string, tenantId: string): Promise<string[]> {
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

  private async loadUserRoles(userId: string, tenantId: string): Promise<string[]> {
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

    const roles = new Set<string>();
    [...userRoles, ...deptRoles].forEach(ur => roles.add(ur.role.name));

    return Array.from(roles);
  }

  private async calculateDataScope(user: any, tenantId: string): Promise<any> {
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

  private async checkIsDepartmentManager(userId: string, tenantId: string): Promise<boolean> {
    const dept = await this.prisma.department.findFirst({
      where: {
        tenantId,
        managerId: userId,
      },
    });
    return !!dept;
  }

  private async getUserDepartmentIds(userId: string, tenantId: string): Promise<string[]> {
    const userDepts = await this.prisma.userDepartment.findMany({
      where: { userId, tenantId },
      select: { departmentId: true },
    });
    return userDepts.map(ud => ud.departmentId);
  }
}
