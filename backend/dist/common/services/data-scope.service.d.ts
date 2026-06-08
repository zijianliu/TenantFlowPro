import { PrismaService } from '../prisma/prisma.service';
export type DataScopeType = 'self' | 'department' | 'department_and_sub' | 'tenant' | 'all';
export declare class DataScopeService {
    private prisma;
    constructor(prisma: PrismaService);
    getDataScopeFilter(creatorField?: string): Promise<any>;
    private getDepartmentAndSubIds;
    canAccessResource(resourceTenantId: string, resourceCreatorId?: string, resourceDepartmentId?: string): Promise<boolean>;
}
