import { DepartmentService } from './department.service';
export declare class DepartmentController {
    private readonly departmentService;
    constructor(departmentService: DepartmentService);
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
    getDepartmentUsers(id: string): Promise<{
        id: string;
        username: string;
        email: string;
        name: string;
    }[]>;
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
}
