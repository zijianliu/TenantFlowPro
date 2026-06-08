import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RoleService } from './role.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    role: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    rolePermission: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    userRole: {
      create: jest.fn(),
      deleteMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn((fn) => fn({
      role: { create: jest.fn(), update: jest.fn() },
      rolePermission: { create: jest.fn(), deleteMany: jest.fn() },
      userRole: { create: jest.fn(), deleteMany: jest.fn(), findFirst: jest.fn(), count: jest.fn() },
    })),
  })),
}));

describe('RoleService', () => {
  let service: RoleService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RoleService, PrismaService],
    }).compile();

    service = module.get<RoleService>(RoleService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('角色权限', () => {
    it('创建角色并分配权限', async () => {
      const mockRole = {
        id: 'role-1',
        name: '测试角色',
        tenantId: 'tenant-1',
      };

      (prisma.role.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.role.create as jest.Mock).mockResolvedValue(mockRole);

      const ctx = { tenantId: 'tenant-1', userId: 'user-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.create({
        name: '测试角色',
        description: '测试描述',
        permissionIds: ['perm-1', 'perm-2'],
      });

      expect(result).toBeDefined();
      expect(result.name).toBe('测试角色');
    });

    it('角色名称重复应报错', async () => {
      (prisma.role.findFirst as jest.Mock).mockResolvedValue({ id: 'role-1', name: '已存在角色' });

      const ctx = { tenantId: 'tenant-1', userId: 'user-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      await expect(service.create({ name: '已存在角色' })).rejects.toThrow('角色名称已存在');
    });

    it('系统角色不能修改', async () => {
      (prisma.role.findFirst as jest.Mock).mockResolvedValue({
        id: 'role-1',
        name: '系统角色',
        isSystem: true,
        tenantId: 'tenant-1',
      });

      const ctx = { tenantId: 'tenant-1', userId: 'user-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      await expect(service.update('role-1', { name: '新名称' })).rejects.toThrow('系统角色不能修改');
    });
  });
});
