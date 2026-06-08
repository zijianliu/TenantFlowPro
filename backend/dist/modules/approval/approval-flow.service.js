"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApprovalFlowService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const tenant_context_1 = require("../../common/context/tenant-context");
const pagination_1 = require("../../common/utils/pagination");
let ApprovalFlowService = class ApprovalFlowService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(createFlowDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const existing = await this.prisma.approvalFlow.findFirst({
            where: { tenantId, code: createFlowDto.code },
        });
        if (existing) {
            throw new common_1.BadRequestException('审批流编码已存在');
        }
        if (!createFlowDto.nodes || createFlowDto.nodes.length === 0) {
            throw new common_1.BadRequestException('审批流至少需要一个节点');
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
    async findAll(query = {}) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const { page, pageSize, keyword, status } = query;
        const pagination = (0, pagination_1.parsePagination)(page, pageSize);
        const where = { tenantId };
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
    async findOne(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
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
            throw new common_1.NotFoundException('审批流不存在');
        }
        return flow;
    }
    async update(id, updateFlowDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const flow = await this.prisma.approvalFlow.findFirst({
            where: { id, tenantId },
        });
        if (!flow) {
            throw new common_1.NotFoundException('审批流不存在');
        }
        if (flow.status === 'active') {
            throw new common_1.BadRequestException('已启用的审批流不能直接修改，请先停用');
        }
        return this.prisma.$transaction(async (prisma) => {
            const updateData = {};
            if (updateFlowDto.name !== undefined)
                updateData.name = updateFlowDto.name;
            if (updateFlowDto.description !== undefined)
                updateData.description = updateFlowDto.description;
            if (updateFlowDto.status !== undefined)
                updateData.status = updateFlowDto.status;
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
    async remove(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const flow = await this.prisma.approvalFlow.findFirst({
            where: { id, tenantId },
        });
        if (!flow) {
            throw new common_1.NotFoundException('审批流不存在');
        }
        const instanceCount = await this.prisma.approvalInstance.count({
            where: { flowId: id, tenantId },
        });
        if (instanceCount > 0) {
            throw new common_1.BadRequestException('该审批流已有审批实例，无法删除');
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
    async enable(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const flow = await this.prisma.approvalFlow.findFirst({
            where: { id, tenantId },
            include: { nodes: true },
        });
        if (!flow) {
            throw new common_1.NotFoundException('审批流不存在');
        }
        if (flow.nodes.length === 0) {
            throw new common_1.BadRequestException('审批流没有节点，无法启用');
        }
        return this.prisma.approvalFlow.update({
            where: { id },
            data: { status: 'active', version: flow.version + 1 },
        });
    }
    async disable(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const flow = await this.prisma.approvalFlow.findFirst({
            where: { id, tenantId },
        });
        if (!flow) {
            throw new common_1.NotFoundException('审批流不存在');
        }
        return this.prisma.approvalFlow.update({
            where: { id },
            data: { status: 'inactive' },
        });
    }
    async getFlowByCode(code) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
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
            throw new common_1.NotFoundException('审批流不存在或未启用');
        }
        return flow;
    }
};
exports.ApprovalFlowService = ApprovalFlowService;
exports.ApprovalFlowService = ApprovalFlowService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ApprovalFlowService);
//# sourceMappingURL=approval-flow.service.js.map