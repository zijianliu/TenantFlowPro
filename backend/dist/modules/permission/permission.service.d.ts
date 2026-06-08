import { PrismaService } from '../../common/prisma/prisma.service';
export declare class PermissionService {
    private prisma;
    constructor(prisma: PrismaService);
    findAll(query?: any): Promise<unknown[]>;
    private groupByModule;
    getAllPermissions(): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        description: string | null;
        code: string;
        type: string;
        module: string;
    }[]>;
    syncDefaultPermissions(): Promise<{
        message: string;
        count: number;
    }>;
    getUserPermissions(userId: string): Promise<string[]>;
}
