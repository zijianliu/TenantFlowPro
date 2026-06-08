import { PrismaService } from '../../common/prisma/prisma.service';
export declare class DepartmentService {
    private prisma;
    constructor(prisma: PrismaService);
    create(createDeptDto: any): Promise<{
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        parentId: string | null;
        managerId: string | null;
    }>;
    findAll(): Promise<any[]>;
    private buildDepartmentTree;
    findOne(id: string): Promise<{
        parent: {
            id: string;
            tenantId: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            parentId: string | null;
            managerId: string | null;
        };
        manager: {
            id: string;
            name: string;
        };
    } & {
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        parentId: string | null;
        managerId: string | null;
    }>;
    update(id: string, updateDeptDto: any): Promise<{
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        parentId: string | null;
        managerId: string | null;
    }>;
    remove(id: string): Promise<{
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        parentId: string | null;
        managerId: string | null;
    }>;
    getAllChildDepartmentIds(deptId: string): Promise<string[]>;
    getDepartmentUsers(id: string): Promise<{
        id: string;
        username: string;
        email: string;
        name: string;
    }[]>;
}
