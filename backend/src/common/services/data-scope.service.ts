import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContextHolder } from '../context/tenant-context';

export type DataScopeType = 'self' | 'department' | 'department_and_sub' | 'tenant' | 'all';

@Injectable()
export class DataScopeService {
  constructor(private prisma: PrismaService) {}

  async getDataScopeFilter(creatorField: string = 'creatorId'): Promise<any> {
    const ctx = TenantContextHolder.getContext();
    
    if (!ctx) {
      return {};
    }

    const scope = ctx.dataScope;
    const userId = ctx.userId;
    const tenantId = ctx.tenantId;

    switch (scope) {
      case 'all':
        return {};
      
      case 'tenant':
        return { tenantId };
      
      case 'department_and_sub':
        const deptIds = await this.getDepartmentAndSubIds(ctx.departmentIds, tenantId);
        return {
          tenantId,
          OR: [
            { [creatorField]: userId },
            {
              creator: {
                userDepartments: {
                  some: {
                    departmentId: { in: deptIds },
                  },
                },
              },
            },
          ],
        };
      
      case 'department':
        return {
          tenantId,
          OR: [
            { [creatorField]: userId },
            {
              creator: {
                userDepartments: {
                  some: {
                    departmentId: { in: ctx.departmentIds },
                  },
                },
              },
            },
          ],
        };
      
      case 'self':
      default:
        return {
          tenantId,
          [creatorField]: userId,
        };
    }
  }

  private async getDepartmentAndSubIds(deptIds: string[], tenantId: string): Promise<string[]> {
    const allIds = new Set<string>(deptIds);
    const stack = [...deptIds];

    while (stack.length > 0) {
      const currentId = stack.pop()!;
      const children = await this.prisma.department.findMany({
        where: { parentId: currentId, tenantId },
        select: { id: true },
      });
      
      for (const child of children) {
        if (!allIds.has(child.id)) {
          allIds.add(child.id);
          stack.push(child.id);
        }
      }
    }

    return Array.from(allIds);
  }

  async canAccessResource(
    resourceTenantId: string,
    resourceCreatorId?: string,
    resourceDepartmentId?: string,
  ): Promise<boolean> {
    const ctx = TenantContextHolder.getContext();
    
    if (!ctx) {
      return false;
    }

    if (ctx.isSuperAdmin) {
      return true;
    }

    if (ctx.tenantId !== resourceTenantId) {
      return false;
    }

    const scope = ctx.dataScope;

    switch (scope) {
      case 'all':
      case 'tenant':
        return true;
      
      case 'self':
        return resourceCreatorId === ctx.userId;
      
      case 'department':
        if (resourceCreatorId === ctx.userId) return true;
        if (resourceDepartmentId && ctx.departmentIds.includes(resourceDepartmentId)) {
          return true;
        }
        return false;
      
      case 'department_and_sub':
        if (resourceCreatorId === ctx.userId) return true;
        const allDeptIds = await this.getDepartmentAndSubIds(ctx.departmentIds, ctx.tenantId);
        if (resourceDepartmentId && allDeptIds.includes(resourceDepartmentId)) {
          return true;
        }
        return false;
      
      default:
        return false;
    }
  }
}
