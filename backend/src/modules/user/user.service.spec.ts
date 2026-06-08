import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { UserService } from './user.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    user: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    userDepartment: {
      create: jest.fn(),
      deleteMany: jest.fn(),
    },
    userRole: {
      create: jest.fn(),
      deleteMany: jest.fn(),
      findMany: jest.fn(),
    },
    departmentRole: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn((fn) => fn({
      user: { create: jest.fn(), update: jest.fn() },
      userDepartment: { create: jest.fn(), deleteMany: jest.fn() },
      userRole: { create: jest.fn(), deleteMany: jest.fn(), findMany: jest.fn() },
    })),
  })),
}));

describe('UserService', () => {
  let service: UserService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserService, PrismaService],
    }).compile();

    service = module.get<UserService>(UserService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('用户数据隔离', () => {
    it('用户只能看到自己租户的用户列表', async () => {
      const mockUsers = [
        { id: 'user-1', name: '用户1', tenantId: 'tenant-1', userDepartments: [], userRoles: [] },
      ];

      (prisma.user.count as jest.Mock).mockResolvedValue(1);
      (prisma.user.findMany as jest.Mock).mockResolvedValue(mockUsers);

      const ctx = { tenantId: 'tenant-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.findAll();
      expect(result.list.length).toBe(1);
      expect(result.list[0].id).toBe('user-1');
    });

    it('用户不能跨租户访问其他用户', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);

      const ctx = { tenantId: 'tenant-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      await expect(service.findOne('user-from-tenant-2')).rejects.toThrow('用户不存在');
    });
  });

  describe('用户权限', () => {
    it('用户通过角色获得权限', async () => {
      const mockUserRoles = [
        {
          role: {
            rolePermissions: [
              { permission: { code: 'user:view' } },
              { permission: { code: 'user:create' } },
            ],
          },
        },
      ];

      (prisma.userRole.findMany as jest.Mock).mockResolvedValue(mockUserRoles);
      (prisma.departmentRole.findMany as jest.Mock).mockResolvedValue([]);

      const ctx = { tenantId: 'tenant-1' };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const permissions = await service.getUserPermissions('user-1');
      expect(permissions).toContain('user:view');
      expect(permissions).toContain('user:create');
    });

    it('用户通过部门继承角色权限', async () => {
      (prisma.userRole.findMany as jest.Mock).mockResolvedValue([]);
      
      const mockDeptRoles = [
        {
          role: {
            rolePermissions: [
              { permission: { code: 'approval:apply' } },
            ],
          },
        },
      ];
      (prisma.departmentRole.findMany as jest.Mock).mockResolvedValue(mockDeptRoles);

      const ctx = { tenantId: 'tenant-1' };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const permissions = await service.getUserPermissions('user-1');
      expect(permissions).toContain('approval:apply');
    });
  });
});
