import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';
import { DataScopeService } from '../../common/services/data-scope.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    department: {
      findMany: jest.fn(),
    },
  })),
}));

describe('DataScopeService', () => {
  let service: DataScopeService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DataScopeService, PrismaService],
    }).compile();

    service = module.get<DataScopeService>(DataScopeService);
    prisma = module.get<PrismaService>(PrismaService);
    TenantContextHolder.clear();
  });

  afterEach(() => {
    TenantContextHolder.clear();
  });

  describe('数据权限测试', () => {
    it('普通员工只能查看自己创建的数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: false,
        permissions: [],
        roles: [],
        dataScope: 'self',
        departmentIds: ['dept-1'],
      });

      const filter = await service.getDataScopeFilter();
      expect(filter.tenantId).toBe('tenant-1');
      expect(filter.creatorId).toBe('user-1');
    });

    it('部门主管可以查看本部门数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: false,
        permissions: [],
        roles: [],
        dataScope: 'department',
        departmentIds: ['dept-1'],
      });

      const filter = await service.getDataScopeFilter();
      expect(filter.tenantId).toBe('tenant-1');
      expect(filter.OR).toBeDefined();
    });

    it('部门主管可以查看下级部门数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: false,
        permissions: [],
        roles: [],
        dataScope: 'department_and_sub',
        departmentIds: ['dept-1'],
      });

      (prisma.department.findMany as jest.Mock)
        .mockResolvedValueOnce([{ id: 'dept-2' }, { id: 'dept-3' }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const filter = await service.getDataScopeFilter();
      expect(filter.tenantId).toBe('tenant-1');
      expect(filter.OR).toBeDefined();
    });

    it('租户管理员可以查看本租户全部数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: false,
        permissions: [],
        roles: [],
        dataScope: 'tenant',
        departmentIds: [],
      });

      const filter = await service.getDataScopeFilter();
      expect(filter.tenantId).toBe('tenant-1');
      expect(filter.creatorId).toBeUndefined();
    });

    it('超级管理员可以跨租户查看数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: true,
        permissions: [],
        roles: [],
        dataScope: 'all',
        departmentIds: [],
      });

      const filter = await service.getDataScopeFilter();
      expect(filter.tenantId).toBeUndefined();
    });
  });

  describe('资源访问控制', () => {
    it('普通员工不能访问其他用户创建的数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: false,
        permissions: [],
        roles: [],
        dataScope: 'self',
        departmentIds: ['dept-1'],
      });

      const canAccess = await service.canAccessResource('tenant-1', 'user-2');
      expect(canAccess).toBe(false);
    });

    it('普通员工可以访问自己创建的数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: false,
        permissions: [],
        roles: [],
        dataScope: 'self',
        departmentIds: ['dept-1'],
      });

      const canAccess = await service.canAccessResource('tenant-1', 'user-1');
      expect(canAccess).toBe(true);
    });

    it('用户不能访问其他租户的数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'user-1',
        isSuperAdmin: false,
        permissions: [],
        roles: [],
        dataScope: 'tenant',
        departmentIds: [],
      });

      const canAccess = await service.canAccessResource('tenant-2', 'user-2');
      expect(canAccess).toBe(false);
    });

    it('超级管理员可以访问所有租户数据', async () => {
      TenantContextHolder.setContext({
        tenantId: 'tenant-1',
        userId: 'super-admin',
        isSuperAdmin: true,
        permissions: [],
        roles: [],
        dataScope: 'all',
        departmentIds: [],
      });

      const canAccess = await service.canAccessResource('tenant-2', 'user-2');
      expect(canAccess).toBe(true);
    });
  });
});
