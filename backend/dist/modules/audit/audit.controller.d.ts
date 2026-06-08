import { AuditService } from './audit.service';
export declare class AuditController {
    private readonly auditService;
    constructor(auditService: AuditService);
    findAll(query: any): Promise<{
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
}
