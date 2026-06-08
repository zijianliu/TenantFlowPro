import { PrismaService } from '../../common/prisma/prisma.service';
export declare class AuditService {
    private prisma;
    constructor(prisma: PrismaService);
    findAll(query?: any): Promise<{
        total: number;
        list: {
            id: string;
            tenantId: string;
            createdAt: Date;
            operationType: string;
            targetType: string;
            operatorId: string;
            operatorName: string;
            targetId: string;
            beforeData: import("@prisma/client/runtime/library").JsonValue | null;
            afterData: import("@prisma/client/runtime/library").JsonValue | null;
            ip: string | null;
            userAgent: string | null;
        }[];
        page: number;
        pageSize: number;
    }>;
    findOne(id: string): Promise<{
        id: string;
        tenantId: string;
        createdAt: Date;
        operationType: string;
        targetType: string;
        operatorId: string;
        operatorName: string;
        targetId: string;
        beforeData: import("@prisma/client/runtime/library").JsonValue | null;
        afterData: import("@prisma/client/runtime/library").JsonValue | null;
        ip: string | null;
        userAgent: string | null;
    }>;
    createLog(logData: any): Promise<{
        id: string;
        tenantId: string;
        createdAt: Date;
        operationType: string;
        targetType: string;
        operatorId: string;
        operatorName: string;
        targetId: string;
        beforeData: import("@prisma/client/runtime/library").JsonValue | null;
        afterData: import("@prisma/client/runtime/library").JsonValue | null;
        ip: string | null;
        userAgent: string | null;
    }>;
}
