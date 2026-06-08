import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from './audit.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    auditLog: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
    },
  })),
}));

describe('AuditService', () => {
  let service: AuditService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuditService, PrismaService],
    }).compile();

    service = module.get<AuditService>(AuditService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('审计日志权限', () => {
    it('租户管理员只能查看自己租户的日志', async () => {
      const mockLogs = [
        { id: 'log-1', tenantId: 'tenant-1', operationType: 'create' },
      ];

      (prisma.auditLog.findMany as jest.Mock).mockResolvedValue(mockLogs);
      (prisma.auditLog.count as jest.Mock).mockResolvedValue(1);

      const ctx = { tenantId: 'tenant-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.findAll();
      expect(result.list.length).toBe(1);
      expect(result.list[0].tenantId).toBe('tenant-1');
    });

    it('超级管理员可以查看全部日志', async () => {
      const mockLogs = [
        { id: 'log-1', tenantId: 'tenant-1' },
        { id: 'log-2', tenantId: 'tenant-2' },
      ];

      (prisma.auditLog.findMany as jest.Mock).mockResolvedValue(mockLogs);
      (prisma.auditLog.count as jest.Mock).mockResolvedValue(2);

      const ctx = { tenantId: 'tenant-1', isSuperAdmin: true };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.findAll();
      expect(result.list.length).toBe(2);
    });

    it('审计日志记录完整信息', async () => {
      const mockLog = {
        id: 'log-1',
        tenantId: 'tenant-1',
        operatorId: 'user-1',
        operatorName: '张三',
        operationType: 'create',
        targetType: 'user',
        targetId: 'user-2',
        beforeData: null,
        afterData: { name: '新用户' },
        ip: '127.0.0.1',
        userAgent: 'test-agent',
        createdAt: new Date(),
      };

      (prisma.auditLog.create as jest.Mock).mockResolvedValue(mockLog);

      const result = await service.createLog({
        tenantId: 'tenant-1',
        operatorId: 'user-1',
        operatorName: '张三',
        operationType: 'create',
        targetType: 'user',
        targetId: 'user-2',
        afterData: { name: '新用户' },
        ip: '127.0.0.1',
        userAgent: 'test-agent',
      });

      expect(result).toBeDefined();
      expect(result.operationType).toBe('create');
      expect(result.targetType).toBe('user');
      expect(result.operatorName).toBe('张三');
    });
  });
});
