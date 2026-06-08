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
exports.ApprovalInstanceService = exports.NodeStatus = exports.ApprovalAction = exports.ApprovalStatus = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const tenant_context_1 = require("../../common/context/tenant-context");
const approval_flow_service_1 = require("./approval-flow.service");
const pagination_1 = require("../../common/utils/pagination");
var ApprovalStatus;
(function (ApprovalStatus) {
    ApprovalStatus["PENDING"] = "pending";
    ApprovalStatus["APPROVING"] = "approving";
    ApprovalStatus["APPROVED"] = "approved";
    ApprovalStatus["REJECTED"] = "rejected";
    ApprovalStatus["CANCELLED"] = "cancelled";
})(ApprovalStatus || (exports.ApprovalStatus = ApprovalStatus = {}));
var ApprovalAction;
(function (ApprovalAction) {
    ApprovalAction["APPROVE"] = "approve";
    ApprovalAction["REJECT"] = "reject";
    ApprovalAction["CANCEL"] = "cancel";
})(ApprovalAction || (exports.ApprovalAction = ApprovalAction = {}));
var NodeStatus;
(function (NodeStatus) {
    NodeStatus["PENDING"] = "pending";
    NodeStatus["APPROVING"] = "approving";
    NodeStatus["APPROVED"] = "approved";
    NodeStatus["REJECTED"] = "rejected";
})(NodeStatus || (exports.NodeStatus = NodeStatus = {}));
let ApprovalInstanceService = class ApprovalInstanceService {
    constructor(prisma, flowService) {
        this.prisma = prisma;
        this.flowService = flowService;
    }
    async submitApplication(submitDto) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const userId = ctx?.userId;
        const flow = await this.flowService.getFlowByCode(submitDto.flowCode);
        if (!flow || flow.nodes.length === 0) {
            throw new common_1.BadRequestException('审批流配置无效');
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
                    creatorId: userId,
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
    async approve(instanceId, comment) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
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
                throw new common_1.NotFoundException('审批实例不存在');
            }
            if (instance.status !== ApprovalStatus.APPROVING) {
                throw new common_1.BadRequestException('当前审批状态不允许操作');
            }
            const currentNode = instance.nodeSnapshots.find(n => n.status === NodeStatus.APPROVING);
            if (!currentNode) {
                throw new common_1.BadRequestException('没有待审批的节点');
            }
            const canApprove = await this.checkCanApprove(userId, currentNode, tenantId, prisma);
            if (!canApprove) {
                throw new common_1.ForbiddenException('您没有审批权限');
            }
            const alreadyApproved = await prisma.approvalRecord.findFirst({
                where: {
                    instanceId,
                    nodeSnapshotId: currentNode.id,
                    approverId: userId,
                },
            });
            if (alreadyApproved) {
                throw new common_1.BadRequestException('您已经审批过该节点');
            }
            await prisma.approvalRecord.create({
                data: {
                    instanceId,
                    nodeId: currentNode.nodeId,
                    nodeSnapshotId: currentNode.id,
                    approverId: userId,
                    action: ApprovalAction.APPROVE,
                    comment,
                },
            });
            const nextNode = instance.nodeSnapshots.find(n => n.nodeOrder === currentNode.nodeOrder + 1);
            if (nextNode) {
                await prisma.approvalNodeSnapshot.update({
                    where: { id: currentNode.id },
                    data: { status: NodeStatus.APPROVED },
                });
                await prisma.approvalNodeSnapshot.update({
                    where: { id: nextNode.id },
                    data: { status: NodeStatus.APPROVING },
                });
                const updatedInstance = await prisma.approvalInstance.update({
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
            }
            else {
                await prisma.approvalNodeSnapshot.update({
                    where: { id: currentNode.id },
                    data: { status: NodeStatus.APPROVED },
                });
                const updatedInstance = await prisma.approvalInstance.update({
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
    async reject(instanceId, comment) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const userId = ctx?.userId;
        const tenantId = ctx?.tenantId;
        if (!comment || comment.trim().length === 0) {
            throw new common_1.BadRequestException('拒绝时必须填写原因');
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
                throw new common_1.NotFoundException('审批实例不存在');
            }
            if (instance.status !== ApprovalStatus.APPROVING) {
                throw new common_1.BadRequestException('当前审批状态不允许操作');
            }
            const currentNode = instance.nodeSnapshots.find(n => n.status === NodeStatus.APPROVING);
            if (!currentNode) {
                throw new common_1.BadRequestException('没有待审批的节点');
            }
            const canApprove = await this.checkCanApprove(userId, currentNode, tenantId, prisma);
            if (!canApprove) {
                throw new common_1.ForbiddenException('您没有审批权限');
            }
            const alreadyApproved = await prisma.approvalRecord.findFirst({
                where: {
                    instanceId,
                    nodeSnapshotId: currentNode.id,
                    approverId: userId,
                },
            });
            if (alreadyApproved) {
                throw new common_1.BadRequestException('您已经审批过该节点');
            }
            await prisma.approvalRecord.create({
                data: {
                    instanceId,
                    nodeId: currentNode.nodeId,
                    nodeSnapshotId: currentNode.id,
                    approverId: userId,
                    action: ApprovalAction.REJECT,
                    comment,
                },
            });
            await prisma.approvalNodeSnapshot.update({
                where: { id: currentNode.id },
                data: { status: NodeStatus.REJECTED },
            });
            const updatedInstance = await prisma.approvalInstance.update({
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
    async cancel(instanceId, comment) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const userId = ctx?.userId;
        const tenantId = ctx?.tenantId;
        return this.prisma.$transaction(async (prisma) => {
            const instance = await prisma.approvalInstance.findFirst({
                where: { id: instanceId, tenantId },
            });
            if (!instance) {
                throw new common_1.NotFoundException('审批实例不存在');
            }
            if (instance.creatorId !== userId && !ctx?.isSuperAdmin) {
                throw new common_1.ForbiddenException('只有申请人或超级管理员可以撤回');
            }
            if (instance.status === ApprovalStatus.APPROVED || instance.status === ApprovalStatus.REJECTED) {
                throw new common_1.BadRequestException('已完成的审批不能撤回');
            }
            const updatedInstance = await prisma.approvalInstance.update({
                where: { id: instanceId },
                data: {
                    status: ApprovalStatus.CANCELLED,
                    currentNodeId: null,
                },
            });
            await prisma.approvalRecord.create({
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
    async checkCanApprove(userId, node, tenantId, prisma) {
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
                if (!instance)
                    return false;
                const applicantDepts = await prisma.userDepartment.findMany({
                    where: { userId: instance.creatorId, tenantId, isPrimary: true },
                });
                if (applicantDepts.length === 0)
                    return false;
                const applicantDept = applicantDepts[0];
                const managerDept = await prisma.department.findFirst({
                    where: { id: applicantDept.departmentId, managerId: userId },
                });
                return !!managerDept;
            default:
                return false;
        }
    }
    async getMyApplications(query = {}) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const userId = ctx?.userId;
        const tenantId = ctx?.tenantId;
        const { page, pageSize, status } = query;
        const pagination = (0, pagination_1.parsePagination)(page, pageSize);
        const where = { creatorId: userId, tenantId };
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
    async getMyTodo(query = {}) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const userId = ctx?.userId;
        const tenantId = ctx?.tenantId;
        const { page, pageSize } = query;
        const pagination = (0, pagination_1.parsePagination)(page, pageSize);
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
        const where = {
            status: ApprovalStatus.APPROVING,
            tenantId,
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
        };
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
    async findOne(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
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
            throw new common_1.NotFoundException('审批实例不存在');
        }
        return instance;
    }
    async findAll(query = {}) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const tenantId = ctx?.tenantId;
        const { page, pageSize, status, flowId } = query;
        const pagination = (0, pagination_1.parsePagination)(page, pageSize);
        const where = { tenantId };
        if (status)
            where.status = status;
        if (flowId)
            where.flowId = flowId;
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
};
exports.ApprovalInstanceService = ApprovalInstanceService;
exports.ApprovalInstanceService = ApprovalInstanceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        approval_flow_service_1.ApprovalFlowService])
], ApprovalInstanceService);
//# sourceMappingURL=approval-instance.service.js.map