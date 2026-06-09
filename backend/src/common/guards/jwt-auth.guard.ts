import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);
    
    if (!token) {
      throw new UnauthorizedException('未登录');
    }

    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'default-secret',
      });
      request.user = payload;
      return this.loadUserPermissions(request);
    } catch {
      throw new UnauthorizedException('登录已过期，请重新登录');
    }
  }

  private async loadUserPermissions(request: any): Promise<boolean> {
    const user = request.user;
    if (!user || user.isSuperAdmin) {
      return true;
    }

    try {
      const rolePermissions = await this.prisma.rolePermission.findMany({
        where: {
          role: {
            userRoles: {
              some: {
                userId: user.userId,
                tenantId: user.tenantId,
              },
            },
          },
        },
        select: {
          permission: {
            select: { code: true },
          },
        },
        distinct: ['permissionId'],
      });

      const departmentRoles = await this.prisma.departmentRole.findMany({
        where: {
          department: {
            userDepartments: {
              some: {
                userId: user.userId,
                tenantId: user.tenantId,
              },
            },
          },
        },
        select: {
          role: {
            select: {
              rolePermissions: {
                select: {
                  permission: { select: { code: true } },
                },
              },
            },
          },
        },
      });

      const permissionSet = new Set<string>();
      rolePermissions.forEach(rp => permissionSet.add(rp.permission.code));
      departmentRoles.forEach(dr => {
        dr.role.rolePermissions.forEach(rp => permissionSet.add(rp.permission.code));
      });

      request.user = {
        ...user,
        permissions: Array.from(permissionSet),
      };
    } catch (e) {
      request.user = { ...user, permissions: [] };
    }

    return true;
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
