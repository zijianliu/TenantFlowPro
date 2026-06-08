import { PrismaService } from '../../common/prisma/prisma.service';
import { ApprovalFlowService } from './approval-flow.service';
export declare enum ApprovalStatus {
    PENDING = "pending",
    APPROVING = "approving",
    APPROVED = "approved",
    REJECTED = "rejected",
    CANCELLED = "cancelled"
}
export declare enum ApprovalAction {
    APPROVE = "approve",
    REJECT = "reject",
    CANCEL = "cancel"
}
export declare enum NodeStatus {
    PENDING = "pending",
    APPROVING = "approving",
    APPROVED = "approved",
    REJECTED = "rejected"
}
export declare class ApprovalInstanceService {
    private prisma;
    private flowService;
    constructor(prisma: PrismaService, flowService: ApprovalFlowService);
    submitApplication(submitDto: any): Promise<{
        id: string;
        tenantId: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        flowId: string;
        flowVersion: number;
        title: string;
        businessType: string;
        businessId: string;
        currentNodeId: string | null;
        currentNodeOrder: number;
        creatorId: string;
    }>;
    approve(instanceId: string, comment?: string): Promise<any>;
    reject(instanceId: string, comment: string): Promise<any>;
    cancel(instanceId: string, comment?: string): Promise<any>;
    private checkCanApprove;
    getMyApplications(query?: any): Promise<{
        total: number;
        list: ({
            flow: {
                id: string;
                tenantId: string;
                name: string;
                status: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                code: string;
                version: number;
                createdBy: string;
            };
            creator: {
                id: string;
                name: string;
            };
            nodeSnapshots: {
                id: string;
                status: string;
                createdAt: Date;
                departmentId: string | null;
                nodeOrder: number;
                nodeType: string;
                approverType: string;
                approverRoleId: string | null;
                approverUserId: string | null;
                instanceId: string;
                nodeId: string;
                nodeName: string;
            }[];
        } & {
            id: string;
            tenantId: string;
            status: string;
            createdAt: Date;
            updatedAt: Date;
            flowId: string;
            flowVersion: number;
            title: string;
            businessType: string;
            businessId: string;
            currentNodeId: string | null;
            currentNodeOrder: number;
            creatorId: string;
        })[];
        page: number;
        pageSize: number;
    }>;
    getMyTodo(query?: any): Promise<{
        total: number;
        list: ({
            flow: {
                id: string;
                tenantId: string;
                name: string;
                status: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                code: string;
                version: number;
                createdBy: string;
            };
            creator: {
                id: string;
                name: string;
            };
            nodeSnapshots: {
                id: string;
                status: string;
                createdAt: Date;
                departmentId: string | null;
                nodeOrder: number;
                nodeType: string;
                approverType: string;
                approverRoleId: string | null;
                approverUserId: string | null;
                instanceId: string;
                nodeId: string;
                nodeName: string;
            }[];
        } & {
            id: string;
            tenantId: string;
            status: string;
            createdAt: Date;
            updatedAt: Date;
            flowId: string;
            flowVersion: number;
            title: string;
            businessType: string;
            businessId: string;
            currentNodeId: string | null;
            currentNodeOrder: number;
            creatorId: string;
        })[];
        page: number;
        pageSize: number;
    }>;
    findOne(id: string): Promise<{
        flow: {
            id: string;
            tenantId: string;
            name: string;
            status: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            code: string;
            version: number;
            createdBy: string;
        };
        creator: {
            id: string;
            username: string;
            name: string;
        };
        records: ({
            approver: {
                id: string;
                name: string;
            };
        } & {
            id: string;
            createdAt: Date;
            instanceId: string;
            nodeId: string;
            nodeSnapshotId: string;
            approverId: string;
            action: string;
            comment: string | null;
        })[];
        nodeSnapshots: {
            id: string;
            status: string;
            createdAt: Date;
            departmentId: string | null;
            nodeOrder: number;
            nodeType: string;
            approverType: string;
            approverRoleId: string | null;
            approverUserId: string | null;
            instanceId: string;
            nodeId: string;
            nodeName: string;
        }[];
    } & {
        id: string;
        tenantId: string;
        status: string;
        createdAt: Date;
        updatedAt: Date;
        flowId: string;
        flowVersion: number;
        title: string;
        businessType: string;
        businessId: string;
        currentNodeId: string | null;
        currentNodeOrder: number;
        creatorId: string;
    }>;
    findAll(query?: any): Promise<{
        total: number;
        list: ({
            flow: {
                id: string;
                tenantId: string;
                name: string;
                status: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                code: string;
                version: number;
                createdBy: string;
            };
            creator: {
                id: string;
                name: string;
            };
        } & {
            id: string;
            tenantId: string;
            status: string;
            createdAt: Date;
            updatedAt: Date;
            flowId: string;
            flowVersion: number;
            title: string;
            businessType: string;
            businessId: string;
            currentNodeId: string | null;
            currentNodeOrder: number;
            creatorId: string;
        })[];
        page: number;
        pageSize: number;
    }>;
}
