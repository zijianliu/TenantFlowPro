import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';
import { ApprovalFlowService } from './approval-flow.service';
import { parsePagination } from '../../common/utils/pagination';

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVING = 'approving',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export enum ApprovalAction {
  APPROVE = 'approve',
  REJECT = 'reject',
  CANCEL = 'cancel',
}

export enum NodeStatus {
  PENDING = 'pending',
  APPROVING = 'approving',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Injectable()
export class ApprovalInstanceService {
  constructor(
    private prisma: PrismaService,
    private flowService: ApprovalFlowService,
  ) {}

  async submitApplication(submitDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;
    const userId = ctx?.userId;

    const flow = await this.flowService.getFlowByCode(submitDto.flowCode);

    if (!flow || flow.nodes.length === 0) {
      throw new BadRequestException('审批流配置无效');
    }

    return this.prisma.$transaction(async (prisma) => {
      const firstNode = flow.nodes[0];
      
      const instance = await prisma.approvalInstance.create({
        data: {
          tenantId,
          flowId: flow.id,
          flowVersion: flow.version,
          title: submitDto.title,
          businessType: submitDto.businessType,
          businessId: submitDto.businessId,
          status: ApprovalStatus.APPROVING,
          currentNodeId: firstNode.id,
          currentNodeOrder: firstNode.nodeOrder,
          creatorId: userId!,
        },
      });

      for (const node of flow.nodes) {
        await prisma.approvalNodeSnapshot.create({
          data: {
            instanceId: instance.id,
            nodeId: node.id,
            nodeName: node.name,
            nodeOrder: node.nodeOrder,
            nodeType: node.nodeType,
            approverType: node.approverType,
            approverRoleId: node.approverRoleId,
            approverUserId: node.approverUserId,
            departmentId: node.departmentId,
            status: node.nodeOrder === 1 ? NodeStatus.APPROVING : NodeStatus.PENDING,
          },
        });
      }

      return instance;
    });
  }

  async approve(instanceId: string, comment?: string) {
    const ctx = TenantContextHolder.getContext();
    const userId = ctx?.userId;
    const tenantId = ctx?.tenantId;

    return this.prisma.$transaction(async (prisma) => {
      const instance = await prisma.approvalInstance.findFirst({
        where: { id: instanceId, tenantId },
        include: {
          nodeSnapshots: {
            orderBy: { nodeOrder: 'asc' },
          },
          records: true,
        },
      });

      if (!instance) {
        throw new NotFoundException('审批实例不存在');
      }

      if (instance.status !== ApprovalStatus.APPROVING) {
        throw new BadRequestException('当前审批状态不允许操作');
      }

      const currentNode = instance.nodeSnapshots.find(
        n => n.status === NodeStatus.APPROVING,
      );

      if (!currentNode) {
        throw new BadRequestException('没有待审批的节点');
      }

      const canApprove = await this.checkCanApprove(
        userId!,
        currentNode,
        tenantId!,
        prisma as any,
      );

      if (!canApprove) {
        throw new ForbiddenException('您没有审批权限');
      }

      const alreadyApproved = await (prisma as any).approvalRecord.findFirst({
        where: {
          instanceId,
          nodeSnapshotId: currentNode.id,
          approverId: userId,
        },
      });

      if (alreadyApproved) {
        throw new BadRequestException('您已经审批过该节点');
      }

      await (prisma as any).approvalRecord.create({
        data: {
          instanceId,
          nodeId: currentNode.nodeId,
          nodeSnapshotId: currentNode.id,
          approverId: userId,
          action: ApprovalAction.APPROVE,
          comment,
        },
      });

      const nextNode = instance.nodeSnapshots.find(
        n => n.nodeOrder === currentNode.nodeOrder + 1,
      );

      if (nextNode) {
        await (prisma as any).approvalNodeSnapshot.update({
          where: { id: currentNode.id },
          data: { status: NodeStatus.APPROVED },
        });

        await (prisma as any).approvalNodeSnapshot.update({
          where: { id: nextNode.id },
          data: { status: NodeStatus.APPROVING },
        });

        const updatedInstance = await (prisma as any).approvalInstance.update({
          where: { id: instanceId },
          data: {
            currentNodeId: nextNode.nodeId,
            currentNodeOrder: nextNode.nodeOrder,
          },
        });

        return {
          ...updatedInstance,
          message: '审批通过，进入下一节点',
        };
      } else {
        await (prisma as any).approvalNodeSnapshot.update({
          where: { id: currentNode.id },
          data: { status: NodeStatus.APPROVED },
        });

        const updatedInstance = await (prisma as any).approvalInstance.update({
          where: { id: instanceId },
          data: {
            status: ApprovalStatus.APPROVED,
            currentNodeId: null,
            currentNodeOrder: instance.nodeSnapshots.length,
          },
        });

        return {
          ...updatedInstance,
          message: '审批通过，全部流程完成',
        };
      }
    });
  }

  async reject(instanceId: string, comment: string) {
    const ctx = TenantContextHolder.getContext();
    const userId = ctx?.userId;
    const tenantId = ctx?.tenantId;

    if (!comment || comment.trim().length === 0) {
      throw new BadRequestException('拒绝时必须填写原因');
    }

    return this.prisma.$transaction(async (prisma) => {
      const instance = await prisma.approvalInstance.findFirst({
        where: { id: instanceId, tenantId },
        include: {
          nodeSnapshots: {
            orderBy: { nodeOrder: 'asc' },
          },
        },
      });

      if (!instance) {
        throw new NotFoundException('审批实例不存在');
      }

      if (instance.status !== ApprovalStatus.APPROVING) {
        throw new BadRequestException('当前审批状态不允许操作');
      }

      const currentNode = instance.nodeSnapshots.find(
        n => n.status === NodeStatus.APPROVING,
      );

      if (!currentNode) {
        throw new BadRequestException('没有待审批的节点');
      }

      const canApprove = await this.checkCanApprove(
        userId!,
        currentNode,
        tenantId!,
        prisma as any,
      );

      if (!canApprove) {
        throw new ForbiddenException('您没有审批权限');
      }

      const alreadyApproved = await (prisma as any).approvalRecord.findFirst({
        where: {
          instanceId,
          nodeSnapshotId: currentNode.id,
          approverId: userId,
        },
      });

      if (alreadyApproved) {
        throw new BadRequestException('您已经审批过该节点');
      }

      await (prisma as any).approvalRecord.create({
        data: {
          instanceId,
          nodeId: currentNode.nodeId,
          nodeSnapshotId: currentNode.id,
          approverId: userId,
          action: ApprovalAction.REJECT,
          comment,
        },
      });

      await (prisma as any).approvalNodeSnapshot.update({
        where: { id: currentNode.id },
        data: { status: NodeStatus.REJECTED },
      });

      const updatedInstance = await (prisma as any).approvalInstance.update({
        where: { id: instanceId },
        data: {
          status: ApprovalStatus.REJECTED,
          currentNodeId: null,
        },
      });

      return {
        ...updatedInstance,
        message: '已拒绝',
      };
    });
  }

  async cancel(instanceId: string, comment?: string) {
    const ctx = TenantContextHolder.getContext();
    const userId = ctx?.userId;
    const tenantId = ctx?.tenantId;

    return this.prisma.$transaction(async (prisma) => {
      const instance = await prisma.approvalInstance.findFirst({
        where: { id: instanceId, tenantId },
      });

      if (!instance) {
        throw new NotFoundException('审批实例不存在');
      }

      if (instance.creatorId !== userId && !ctx?.isSuperAdmin) {
        throw new ForbiddenException('只有申请人或超级管理员可以撤回');
      }

      if (instance.status === ApprovalStatus.APPROVED || instance.status === ApprovalStatus.REJECTED) {
        throw new BadRequestException('已完成的审批不能撤回');
      }

      const updatedInstance = await (prisma as any).approvalInstance.update({
        where: { id: instanceId },
        data: {
          status: ApprovalStatus.CANCELLED,
          currentNodeId: null,
        },
      });

      await (prisma as any).approvalRecord.create({
        data: {
          instanceId,
          nodeId: instance.currentNodeId || '',
          nodeSnapshotId: '',
          approverId: userId,
          action: ApprovalAction.CANCEL,
          comment,
        },
      });

      return {
        ...updatedInstance,
        message: '已撤回',
      };
    });
  }

  private async checkCanApprove(
    userId: string,
    node: any,
    tenantId: string,
    prisma: any,
  ): Promise<boolean> {
    const approverType = node.approverType;

    switch (approverType) {
      case 'user':
        return node.approverUserId === userId;

      case 'role':
        const userRoles = await prisma.userRole.findMany({
          where: { userId, tenantId, roleId: node.approverRoleId },
        });
        return userRoles.length > 0;

      case 'department_manager':
        const dept = await prisma.department.findFirst({
          where: {
            tenantId,
            id: node.departmentId,
            managerId: userId,
          },
        });
        return !!dept;

      case 'applicant_department_manager':
        const instance = await prisma.approvalInstance.findUnique({
          where: { id: node.instanceId },
        });
        if (!instance) return false;
        
        const applicantDepts = await prisma.userDepartment.findMany({
          where: { userId: instance.creatorId, tenantId, isPrimary: true },
        });
        
        if (applicantDepts.length === 0) return false;
        
        const applicantDept = applicantDepts[0];
        const managerDept = await prisma.department.findFirst({
          where: { id: applicantDept.departmentId, managerId: userId },
        });
        return !!managerDept;

      default:
        return false;
    }
  }

  async getMyApplications(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    const userId = ctx?.userId;
    const tenantId = ctx?.tenantId;
    const { page, pageSize, status } = query;
    const pagination = parsePagination(page, pageSize);

    const where: any = { creatorId: userId, tenantId };
    if (status) {
      where.status = status;
    }

    const [total, list] = await Promise.all([
      this.prisma.approvalInstance.count({ where }),
      this.prisma.approvalInstance.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        include: {
          flow: true,
          creator: {
            select: { id: true, name: true },
          },
          nodeSnapshots: {
            orderBy: { nodeOrder: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, list, page: pagination.page, pageSize: pagination.pageSize };
  }

  async getMyTodo(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    const userId = ctx?.userId;
    const tenantId = ctx?.tenantId;
    const { page, pageSize } = query;
    const pagination = parsePagination(page, pageSize);

    const userRoles = await this.prisma.userRole.findMany({
      where: { userId, tenantId },
      select: { roleId: true },
    });
    const roleIds = userRoles.map(ur => ur.roleId);

    const managerDepts = await this.prisma.department.findMany({
      where: { tenantId, managerId: userId },
      select: { id: true },
    });
    const managerDeptIds = managerDepts.map(d => d.id);

    let deptStaffUserIds: string[] = [];
    if (managerDeptIds.length > 0) {
      const deptStaff = await this.prisma.userDepartment.findMany({
        where: {
          tenantId,
          departmentId: { in: managerDeptIds },
          isPrimary: true,
        },
        select: { userId: true },
      });
      deptStaffUserIds = deptStaff.map(ud => ud.userId);
    }

    const where: any = {
      status: ApprovalStatus.APPROVING,
      tenantId,
      OR: [
        {
          nodeSnapshots: {
            some: {
              status: NodeStatus.APPROVING,
              OR: [
                { approverType: 'user', approverUserId: userId },
                { approverType: 'role', approverRoleId: { in: roleIds } },
                { approverType: 'department_manager', departmentId: { in: managerDeptIds } },
              ],
            },
          },
        },
        {
          AND: [
            { creatorId: { in: deptStaffUserIds } },
            {
              nodeSnapshots: {
                some: {
                  status: NodeStatus.APPROVING,
                  approverType: 'applicant_department_manager',
                },
              },
            },
          ],
        },
      ],
    };

    if (deptStaffUserIds.length === 0) {
      where.OR = where.OR.slice(0, 1);
    }

    const [total, list] = await Promise.all([
      this.prisma.approvalInstance.count({ where }),
      this.prisma.approvalInstance.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        include: {
          flow: true,
          creator: {
            select: { id: true, name: true },
          },
          nodeSnapshots: {
            orderBy: { nodeOrder: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, list, page: pagination.page, pageSize: pagination.pageSize };
  }

  async findOne(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const instance = await this.prisma.approvalInstance.findFirst({
      where: { id, tenantId },
      include: {
        flow: true,
        creator: {
          select: { id: true, name: true, username: true },
        },
        nodeSnapshots: {
          orderBy: { nodeOrder: 'asc' },
        },
        records: {
          orderBy: { createdAt: 'asc' },
          include: {
            approver: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    if (!instance) {
      throw new NotFoundException('审批实例不存在');
    }

    return instance;
  }

  async findAll(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;
    const { page, pageSize, status, flowId } = query;
    const pagination = parsePagination(page, pageSize);

    const where: any = { tenantId };
    if (status) where.status = status;
    if (flowId) where.flowId = flowId;

    const [total, list] = await Promise.all([
      this.prisma.approvalInstance.count({ where }),
      this.prisma.approvalInstance.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        include: {
          flow: true,
          creator: {
            select: { id: true, name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, list, page: pagination.page, pageSize: pagination.pageSize };
  }
}
