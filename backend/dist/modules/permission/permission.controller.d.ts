import { PermissionService } from './permission.service';
export declare class PermissionController {
    private readonly permissionService;
    constructor(permissionService: PermissionService);
    findAll(query: any): Promise<unknown[]>;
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
}
