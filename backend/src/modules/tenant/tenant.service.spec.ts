import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantService } from './tenant.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    tenant: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    user: {
      create: jest.fn(),
    },
    role: {
      create: jest.fn(),
    },
    userRole: {
      create: jest.fn(),
    },
    $transaction: jest.fn((fn) => fn({
      tenant: { create: jest.fn() },
      user: { create: jest.fn() },
      role: { create: jest.fn() },
      userRole: { create: jest.fn() },
    })),
  })),
}));

describe('TenantService', () => {
  let service: TenantService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TenantService, PrismaService],
    }).compile();

    service = module.get<TenantService>(TenantService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('租户隔离测试', () => {
    it('普通用户只能访问自己租户的数据', async () => {
      const mockTenant = { id: 'tenant-1', name: 'Test Tenant' };
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);
      
      const ctx = { tenantId: 'tenant-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.findOne('tenant-1');
      expect(result).toBeDefined();
      expect(result.id).toBe('tenant-1');
    });

    it('普通用户不能访问其他租户的数据', async () => {
      const ctx = { tenantId: 'tenant-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      await expect(service.findOne('tenant-2')).rejects.toThrow('无权访问其他租户信息');
    });

    it('超级管理员可以访问所有租户数据', async () => {
      const mockTenants = [
        { id: 'tenant-1', name: 'Tenant 1' },
        { id: 'tenant-2', name: 'Tenant 2' },
      ];
      (prisma.tenant.findMany as jest.Mock).mockResolvedValue(mockTenants);
      (prisma.tenant.count as jest.Mock).mockResolvedValue(2);
      
      const ctx = { tenantId: 'tenant-1', isSuperAdmin: true };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.findAll();
      expect(result.list.length).toBe(2);
    });
  });
});
