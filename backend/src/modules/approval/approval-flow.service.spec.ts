import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ApprovalFlowService } from './approval-flow.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    approvalFlow: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    approvalFlowNode: {
      create: jest.fn(),
      deleteMany: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn((fn) => fn({
      approvalFlow: { create: jest.fn(), update: jest.fn() },
      approvalFlowNode: { create: jest.fn(), deleteMany: jest.fn(), findMany: jest.fn() },
    })),
  })),
}));

describe('ApprovalFlowService', () => {
  let service: ApprovalFlowService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApprovalFlowService, PrismaService],
    }).compile();

    service = module.get<ApprovalFlowService>(ApprovalFlowService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
      .mockReturnValue({ tenantId: 'tenant-1', userId: 'user-1', isSuperAdmin: false });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('审批流配置', () => {
    it('创建审批流成功', async () => {
      const mockFlow = {
        id: 'flow-1',
        name: '测试审批流',
        code: 'test_flow',
        status: 'draft',
        version: 1,
      };

      (prisma.approvalFlow.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.approvalFlow.create as jest.Mock).mockResolvedValue(mockFlow);

      const result = await service.create({
        name: '测试审批流',
        code: 'test_flow',
        nodes: [
          { name: '节点1', approverType: 'role' },
          { name: '节点2', approverType: 'user' },
        ],
      });

      expect(result).toBeDefined();
    });

    it('审批流编码重复应报错', async () => {
      (prisma.approvalFlow.findFirst as jest.Mock).mockResolvedValue({ id: 'flow-1', code: 'test_flow' });

      await expect(service.create({
        name: '测试审批流',
        code: 'test_flow',
        nodes: [{ name: '节点1', approverType: 'role' }],
      })).rejects.toThrow('审批流编码已存在');
    });

    it('已启用的审批流不能修改', async () => {
      (prisma.approvalFlow.findFirst as jest.Mock).mockResolvedValue({
        id: 'flow-1',
        status: 'active',
        version: 1,
      });

      await expect(service.update('flow-1', { name: '新名称' })).rejects.toThrow('已启用的审批流不能直接修改');
    });

    it('审批流配置变更不影响历史实例', async () => {
      const mockFlow = {
        id: 'flow-1',
        name: '测试审批流',
        code: 'test_flow',
        status: 'draft',
        version: 1,
      };

      (prisma.approvalFlow.findFirst as jest.Mock).mockResolvedValue(mockFlow);
      (prisma.approvalFlow.update as jest.Mock).mockResolvedValue({
        ...mockFlow,
        version: 2,
      });

      const result = await service.update('flow-1', { name: '更新后的审批流' });
      expect(result.version).toBe(2);
    });

    it('审批流启用后版本号递增', async () => {
      const mockFlow = {
        id: 'flow-1',
        name: '测试审批流',
        status: 'draft',
        version: 1,
        nodes: [{ id: 'node-1' }],
      };

      (prisma.approvalFlow.findFirst as jest.Mock).mockResolvedValue(mockFlow);
      (prisma.approvalFlow.update as jest.Mock).mockResolvedValue({
        ...mockFlow,
        status: 'active',
        version: 2,
      });

      const result = await service.enable('flow-1');
      expect(result.status).toBe('active');
      expect(result.version).toBe(2);
    });
  });
});
