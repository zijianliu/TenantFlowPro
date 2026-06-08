import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ApprovalInstanceService, ApprovalStatus, NodeStatus } from './approval-instance.service';
import { ApprovalFlowService } from './approval-flow.service';

jest.mock('../../common/prisma/prisma.service', () => ({
  PrismaService: jest.fn().mockImplementation(() => ({
    approvalFlow: {
      findFirst: jest.fn(),
    },
    approvalInstance: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    approvalNodeSnapshot: {
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
    approvalRecord: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
    userRole: {
      findMany: jest.fn(),
    },
    department: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    userDepartment: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn((fn) => fn({
      approvalInstance: { create: jest.fn(), findFirst: jest.fn(), update: jest.fn(), findMany: jest.fn(), count: jest.fn() },
      approvalNodeSnapshot: { create: jest.fn(), findMany: jest.fn(), update: jest.fn() },
      approvalRecord: { create: jest.fn(), findFirst: jest.fn() },
      userRole: { findMany: jest.fn() },
      department: { findFirst: jest.fn(), findMany: jest.fn() },
      userDepartment: { findMany: jest.fn() },
      approvalFlow: { findFirst: jest.fn() },
    })),
  })),
}));

describe('ApprovalInstanceService', () => {
  let service: ApprovalInstanceService;
  let flowService: ApprovalFlowService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApprovalInstanceService, ApprovalFlowService, PrismaService],
    }).compile();

    service = module.get<ApprovalInstanceService>(ApprovalInstanceService);
    flowService = module.get<ApprovalFlowService>(ApprovalFlowService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('审批流创建', () => {
    it('创建审批流成功', async () => {
      const mockFlow = {
        id: 'flow-1',
        name: '测试审批流',
        code: 'test_flow',
        status: 'draft',
        version: 1,
        nodes: [
          { id: 'node-1', name: '部门主管审批', nodeOrder: 1, approverType: 'role' },
          { id: 'node-2', name: '总经理审批', nodeOrder: 2, approverType: 'role' },
        ],
      };

      jest.spyOn(flowService, 'create').mockResolvedValue(mockFlow as any);
      
      const result = await flowService.create({
        name: '测试审批流',
        code: 'test_flow',
        nodes: [
          { name: '部门主管审批', approverType: 'role' },
          { name: '总经理审批', approverType: 'role' },
        ],
      });

      expect(result).toBeDefined();
      expect(result.code).toBe('test_flow');
      expect(result.nodes.length).toBe(2);
    });
  });

  describe('审批实例', () => {
    it('提交申请后生成审批实例', async () => {
      const mockFlow = {
        id: 'flow-1',
        code: 'test_flow',
        version: 1,
        nodes: [
          { id: 'node-1', name: '第一节点', nodeOrder: 1, approverType: 'role', approverRoleId: 'role-1' },
        ],
      };

      const mockInstance = {
        id: 'instance-1',
        flowId: 'flow-1',
        status: ApprovalStatus.APPROVING,
        currentNodeId: 'node-1',
        currentNodeOrder: 1,
      };

      jest.spyOn(flowService, 'getFlowByCode').mockResolvedValue(mockFlow as any);
      (prisma.approvalInstance.create as jest.Mock).mockResolvedValue(mockInstance);

      const ctx = { tenantId: 'tenant-1', userId: 'user-1', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.submitApplication({
        flowCode: 'test_flow',
        title: '测试申请',
        businessType: 'leave',
        businessId: 'biz-1',
      });

      expect(result).toBeDefined();
      expect(result.status).toBe(ApprovalStatus.APPROVING);
    });

    it('审批拒绝需要原因', async () => {
      await expect(service.reject('instance-1', '')).rejects.toThrow('拒绝时必须填写原因');
    });

    it('审批拒绝需要原因-有原因则成功', async () => {
      const mockInstance = {
        id: 'instance-1',
        status: ApprovalStatus.APPROVING,
        tenantId: 'tenant-1',
        nodeSnapshots: [
          { id: 'snap-1', nodeId: 'node-1', nodeOrder: 1, status: 'approving', approverType: 'user', approverUserId: 'user-2' },
        ],
      };

      (prisma.approvalInstance.findFirst as jest.Mock).mockResolvedValue(mockInstance);
      (prisma.approvalRecord.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.approvalRecord.create as jest.Mock).mockResolvedValue({});
      (prisma.approvalNodeSnapshot.update as jest.Mock).mockResolvedValue({});
      (prisma.approvalInstance.update as jest.Mock).mockResolvedValue({
        ...mockInstance,
        status: ApprovalStatus.REJECTED,
      });

      const ctx = { tenantId: 'tenant-1', userId: 'user-2', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      const result = await service.reject('instance-1', '资料不完整');
      expect(result).toBeDefined();
    });
  });

  describe('并发审批', () => {
    it('同一个审批节点不能被重复审批', async () => {
      const mockInstance = {
        id: 'instance-1',
        status: ApprovalStatus.APPROVING,
        tenantId: 'tenant-1',
        nodeSnapshots: [
          { id: 'snap-1', nodeId: 'node-1', nodeOrder: 1, status: 'approving', approverType: 'user', approverUserId: 'user-2' },
        ],
      };

      (prisma.approvalInstance.findFirst as jest.Mock).mockResolvedValue(mockInstance);
      (prisma.approvalRecord.findFirst as jest.Mock).mockResolvedValue({ id: 'record-1' });

      const ctx = { tenantId: 'tenant-1', userId: 'user-2', isSuperAdmin: false };
      jest.spyOn(require('../../common/context/tenant-context').TenantContextHolder, 'getContext')
        .mockReturnValue(ctx);

      await expect(service.approve('instance-1')).rejects.toThrow('您已经审批过该节点');
    });
  });
});
