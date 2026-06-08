import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { DepartmentService } from './department.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    department: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    userDepartment: {
      findMany: jest.fn(),
      count: jest.fn(),
    },
  })),
}));

describe('DepartmentService', () => {
  let service: DepartmentService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DepartmentService, PrismaService],
    }).compile();

    service = module.get<DepartmentService>(DepartmentService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('部门数据权限', () => {
    it('部门主管可以查看下级部门数据', async () => {
      const mockDepts = [
        { id: 'dept-1', name: '技术部', parentId: null, managerId: 'user-1' },
        { id: 'dept-2', name: '前端组', parentId: 'dept-1', managerId: 'user-2' },
        { id: 'dept-3', name: '后端组', parentId: 'dept-1', managerId: 'user-3' },
      ];

      (prisma.department.findMany as jest.Mock).mockResolvedValue(mockDepts);

      const result = await service.findAll();
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });

    it('获取所有子部门ID', async () => {
      const mockChildren = [
        { id: 'dept-2' },
        { id: 'dept-3' },
      ];
      
      (prisma.department.findMany as jest.Mock)
        .mockResolvedValueOnce(mockChildren)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const ctx = { tenantId: 'tenant-1' };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const childIds = await service.getAllChildDepartmentIds('dept-1');
      expect(childIds).toContain('dept-2');
      expect(childIds).toContain('dept-3');
    });
  });
});
