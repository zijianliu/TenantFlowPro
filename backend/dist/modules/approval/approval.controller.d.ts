import { ApprovalFlowService } from './approval-flow.service';
import { ApprovalInstanceService } from './approval-instance.service';
export declare class ApprovalController {
    private readonly flowService;
    private readonly instanceService;
    constructor(flowService: ApprovalFlowService, instanceService: ApprovalInstanceService);
    getFlows(query: any): Promise<{
        total: number;
        list: ({
            nodes: {
                id: string;
                name: string;
                createdAt: Date;
                departmentId: string | null;
                nodeOrder: number;
                flowId: string;
                nodeType: string;
                approverType: string;
                approverRoleId: string | null;
                approverUserId: string | null;
            }[];
        } & {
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
        })[];
        page: number;
        pageSize: number;
    }>;
    createFlow(createFlowDto: any): Promise<{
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
    }>;
    getFlow(id: string): Promise<{
        nodes: {
            id: string;
            name: string;
            createdAt: Date;
            departmentId: string | null;
            nodeOrder: number;
            flowId: string;
            nodeType: string;
            approverType: string;
            approverRoleId: string | null;
            approverUserId: string | null;
        }[];
    } & {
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
    }>;
    updateFlow(id: string, updateFlowDto: any): Promise<{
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
    }>;
    deleteFlow(id: string): Promise<{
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
    }>;
    enableFlow(id: string): Promise<{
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
    }>;
    disableFlow(id: string): Promise<{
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
    }>;
    getInstances(query: any): Promise<{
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
    getMyApplications(query: any): Promise<{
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
    getMyTodo(query: any): Promise<{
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
    getInstance(id: string): Promise<{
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
    approve(id: string, body: any): Promise<any>;
    reject(id: string, body: any): Promise<any>;
    cancel(id: string, body: any): Promise<any>;
}
