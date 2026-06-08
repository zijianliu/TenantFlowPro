import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';
import { parsePagination } from '../../common/utils/pagination';

@Injectable()
export class ApprovalFlowService {
  constructor(private prisma: PrismaService) {}

  async create(createFlowDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const existing = await this.prisma.approvalFlow.findFirst({
      where: { tenantId, code: createFlowDto.code },
    });

    if (existing) {
      throw new BadRequestException('审批流编码已存在');
    }

    if (!createFlowDto.nodes || createFlowDto.nodes.length === 0) {
      throw new BadRequestException('审批流至少需要一个节点');
    }

    return this.prisma.$transaction(async (prisma) => {
      const flow = await prisma.approvalFlow.create({
        data: {
          tenantId,
          name: createFlowDto.name,
          code: createFlowDto.code,
          description: createFlowDto.description,
          status: createFlowDto.status || 'draft',
          createdBy: ctx?.userId || '',
          version: 1,
        },
      });

      for (let i = 0; i < createFlowDto.nodes.length; i++) {
        const node = createFlowDto.nodes[i];
        await prisma.approvalFlowNode.create({
          data: {
            flowId: flow.id,
            name: node.name,
            nodeOrder: i + 1,
            nodeType: node.nodeType || 'approve',
            approverType: node.approverType,
            approverRoleId: node.approverRoleId || null,
            approverUserId: node.approverUserId || null,
            departmentId: node.departmentId || null,
          },
        });
      }

      return flow;
    });
  }

  async findAll(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;
    const { page, pageSize, keyword, status } = query;
    const pagination = parsePagination(page, pageSize);

    const where: any = { tenantId };
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { code: { contains: keyword } },
      ];
    }
    if (status) {
      where.status = status;
    }

    const [total, list] = await Promise.all([
      this.prisma.approvalFlow.count({ where }),
      this.prisma.approvalFlow.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        include: {
          nodes: {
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

    const flow = await this.prisma.approvalFlow.findFirst({
      where: { id, tenantId },
      include: {
        nodes: {
          orderBy: { nodeOrder: 'asc' },
        },
      },
    });

    if (!flow) {
      throw new NotFoundException('审批流不存在');
    }

    return flow;
  }

  async update(id: string, updateFlowDto: any) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const flow = await this.prisma.approvalFlow.findFirst({
      where: { id, tenantId },
    });

    if (!flow) {
      throw new NotFoundException('审批流不存在');
    }

    if (flow.status === 'active') {
      throw new BadRequestException('已启用的审批流不能直接修改，请先停用');
    }

    return this.prisma.$transaction(async (prisma) => {
      const updateData: any = {};
      if (updateFlowDto.name !== undefined) updateData.name = updateFlowDto.name;
      if (updateFlowDto.description !== undefined) updateData.description = updateFlowDto.description;
      if (updateFlowDto.status !== undefined) updateData.status = updateFlowDto.status;
      
      updateData.version = flow.version + 1;

      const updatedFlow = await prisma.approvalFlow.update({
        where: { id },
        data: updateData,
      });

      if (updateFlowDto.nodes !== undefined) {
        await prisma.approvalFlowNode.deleteMany({
          where: { flowId: id },
        });

        for (let i = 0; i < updateFlowDto.nodes.length; i++) {
          const node = updateFlowDto.nodes[i];
          await prisma.approvalFlowNode.create({
            data: {
              flowId: id,
              name: node.name,
              nodeOrder: i + 1,
              nodeType: node.nodeType || 'approve',
              approverType: node.approverType,
              approverRoleId: node.approverRoleId || null,
              approverUserId: node.approverUserId || null,
              departmentId: node.departmentId || null,
            },
          });
        }
      }

      return updatedFlow;
    });
  }

  async remove(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const flow = await this.prisma.approvalFlow.findFirst({
      where: { id, tenantId },
    });

    if (!flow) {
      throw new NotFoundException('审批流不存在');
    }

    const instanceCount = await this.prisma.approvalInstance.count({
      where: { flowId: id, tenantId },
    });

    if (instanceCount > 0) {
      throw new BadRequestException('该审批流已有审批实例，无法删除');
    }

    return this.prisma.$transaction(async (prisma) => {
      await prisma.approvalFlowNode.deleteMany({
        where: { flowId: id },
      });
      return prisma.approvalFlow.delete({
        where: { id },
      });
    });
  }

  async enable(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const flow = await this.prisma.approvalFlow.findFirst({
      where: { id, tenantId },
      include: { nodes: true },
    });

    if (!flow) {
      throw new NotFoundException('审批流不存在');
    }

    if (flow.nodes.length === 0) {
      throw new BadRequestException('审批流没有节点，无法启用');
    }

    return this.prisma.approvalFlow.update({
      where: { id },
      data: { status: 'active', version: flow.version + 1 },
    });
  }

  async disable(id: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const flow = await this.prisma.approvalFlow.findFirst({
      where: { id, tenantId },
    });

    if (!flow) {
      throw new NotFoundException('审批流不存在');
    }

    return this.prisma.approvalFlow.update({
      where: { id },
      data: { status: 'inactive' },
    });
  }

  async getFlowByCode(code: string) {
    const ctx = TenantContextHolder.getContext();
    const tenantId = ctx?.tenantId;

    const flow = await this.prisma.approvalFlow.findFirst({
      where: { tenantId, code, status: 'active' },
      include: {
        nodes: {
          orderBy: { nodeOrder: 'asc' },
        },
      },
    });

    if (!flow) {
      throw new NotFoundException('审批流不存在或未启用');
    }

    return flow;
  }
}
