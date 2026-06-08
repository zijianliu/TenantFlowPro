import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';

@Injectable()
export class PermissionService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: any = {}) {
    const { module, type } = query;

    const where: any = {};
    if (module) {
      where.module = module;
    }
    if (type) {
      where.type = type;
    }

    const permissions = await this.prisma.permission.findMany({
      where,
      orderBy: [{ module: 'asc' }, { code: 'asc' }],
    });

    return this.groupByModule(permissions);
  }

  private groupByModule(permissions: any[]) {
    const modules: any = {};
    
    permissions.forEach(perm => {
      if (!modules[perm.module]) {
        modules[perm.module] = {
          module: perm.module,
          permissions: [],
        };
      }
      modules[perm.module].permissions.push(perm);
    });

    return Object.values(modules);
  }

  async getAllPermissions() {
    return this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { code: 'asc' }],
    });
  }

  async syncDefaultPermissions() {
    const defaultPermissions = [
      { code: 'tenant:manage', name: '租户管理', type: 'menu', module: 'system' },
      { code: 'tenant:view', name: '查看租户', type: 'api', module: 'system' },
      { code: 'user:manage', name: '用户管理', type: 'menu', module: 'system' },
      { code: 'user:view', name: '查看用户', type: 'api', module: 'system' },
      { code: 'user:create', name: '创建用户', type: 'api', module: 'system' },
      { code: 'user:update', name: '编辑用户', type: 'api', module: 'system' },
      { code: 'user:delete', name: '删除用户', type: 'api', module: 'system' },
      { code: 'department:manage', name: '部门管理', type: 'menu', module: 'system' },
      { code: 'department:view', name: '查看部门', type: 'api', module: 'system' },
      { code: 'role:manage', name: '角色管理', type: 'menu', module: 'system' },
      { code: 'role:view', name: '查看角色', type: 'api', module: 'system' },
      { code: 'role:create', name: '创建角色', type: 'api', module: 'system' },
      { code: 'role:update', name: '编辑角色', type: 'api', module: 'system' },
      { code: 'role:delete', name: '删除角色', type: 'api', module: 'system' },
      { code: 'permission:view', name: '查看权限', type: 'api', module: 'system' },
      { code: 'approval:flow:manage', name: '审批流管理', type: 'menu', module: 'approval' },
      { code: 'approval:flow:view', name: '查看审批流', type: 'api', module: 'approval' },
      { code: 'approval:flow:create', name: '创建审批流', type: 'api', module: 'approval' },
      { code: 'approval:flow:update', name: '编辑审批流', type: 'api', module: 'approval' },
      { code: 'approval:flow:delete', name: '删除审批流', type: 'api', module: 'approval' },
      { code: 'approval:apply', name: '提交申请', type: 'api', module: 'approval' },
      { code: 'approval:approve', name: '审批操作', type: 'api', module: 'approval' },
      { code: 'approval:my:apply', name: '我的申请', type: 'menu', module: 'approval' },
      { code: 'approval:my:todo', name: '待我审批', type: 'menu', module: 'approval' },
      { code: 'audit:view', name: '查看审计日志', type: 'menu', module: 'audit' },
    ];

    for (const perm of defaultPermissions) {
      await this.prisma.permission.upsert({
        where: { code: perm.code },
        update: { name: perm.name, type: perm.type, module: perm.module },
        create: perm,
      });
    }

    return { message: '权限同步完成', count: defaultPermissions.length };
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
