import { PrismaService } from '../../common/prisma/prisma.service';
export declare class ApprovalFlowService {
    private prisma;
    constructor(prisma: PrismaService);
    create(createFlowDto: any): Promise<{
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
    findAll(query?: any): Promise<{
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
    findOne(id: string): Promise<{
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
    update(id: string, updateFlowDto: any): Promise<{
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
    remove(id: string): Promise<{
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
    enable(id: string): Promise<{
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
    disable(id: string): Promise<{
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
    getFlowByCode(code: string): Promise<{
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
}
