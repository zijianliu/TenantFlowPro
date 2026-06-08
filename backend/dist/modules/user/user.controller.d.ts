import { UserService } from './user.service';
export declare class UserController {
    private readonly userService;
    constructor(userService: UserService);
    create(createUserDto: any): Promise<{
        id: string;
        tenantId: string;
        username: string;
        email: string;
        password: string;
        name: string;
        isSuperAdmin: boolean;
        status: string;
        createdAt: Date;
        updatedAt: Date;
    }>;
    findAll(query: any): Promise<{
        total: number;
        list: {
            id: any;
            username: any;
            name: any;
            email: any;
            status: any;
            isSuperAdmin: any;
            createdAt: any;
            departments: any;
            roles: any;
        }[];
        page: number;
        pageSize: number;
    }>;
    getCurrentUser(user: any): Promise<{
        id: string;
        username: string;
        name: string;
        email: string;
        status: string;
        isSuperAdmin: boolean;
        createdAt: Date;
        departments: any[];
        roles: any[];
    }>;
    findOne(id: string): Promise<{
        id: string;
        username: string;
        name: string;
        email: string;
        status: string;
        isSuperAdmin: boolean;
        createdAt: Date;
        departments: any[];
        roles: any[];
    }>;
    update(id: string, updateUserDto: any): Promise<{
        id: string;
        tenantId: string;
        username: string;
        email: string;
        password: string;
        name: string;
        isSuperAdmin: boolean;
        status: string;
        createdAt: Date;
        updatedAt: Date;
    }>;
    remove(id: string): Promise<{
        id: string;
        tenantId: string;
        username: string;
        email: string;
        password: string;
        name: string;
        isSuperAdmin: boolean;
        status: string;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getUserPermissions(id: string): Promise<string[]>;
}
