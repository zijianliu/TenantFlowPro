import { RoleService } from './role.service';
export declare class RoleController {
    private readonly roleService;
    constructor(roleService: RoleService);
    create(createRoleDto: any): Promise<{
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        isSystem: boolean;
    }>;
    findAll(query: any): Promise<{
        total: number;
        list: ({
            _count: {
                userRoles: number;
                departmentRoles: number;
            };
            rolePermissions: ({
                permission: {
                    id: string;
                    name: string;
                    createdAt: Date;
                    description: string | null;
                    code: string;
                    type: string;
                    module: string;
                };
            } & {
                id: string;
                createdAt: Date;
                roleId: string;
                permissionId: string;
            })[];
        } & {
            id: string;
            tenantId: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            isSystem: boolean;
        })[];
        page: number;
        pageSize: number;
    }>;
    findOne(id: string): Promise<{
        rolePermissions: ({
            permission: {
                id: string;
                name: string;
                createdAt: Date;
                description: string | null;
                code: string;
                type: string;
                module: string;
            };
        } & {
            id: string;
            createdAt: Date;
            roleId: string;
            permissionId: string;
        })[];
    } & {
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        isSystem: boolean;
    }>;
    update(id: string, updateRoleDto: any): Promise<{
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        isSystem: boolean;
    }>;
    remove(id: string): Promise<{
        id: string;
        tenantId: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        isSystem: boolean;
    }>;
    assignRoleToUser(userId: string, roleId: string): Promise<{
        id: string;
        tenantId: string;
        createdAt: Date;
        userId: string;
        roleId: string;
    }>;
    removeRoleFromUser(userId: string, roleId: string): Promise<{
        id: string;
        tenantId: string;
        createdAt: Date;
        userId: string;
        roleId: string;
    }>;
}
