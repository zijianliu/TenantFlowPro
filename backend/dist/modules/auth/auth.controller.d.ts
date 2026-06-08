import { AuthService } from './auth.service';
declare class LoginDto {
    username: string;
    password: string;
    tenantId?: string;
}
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    login(loginDto: LoginDto): Promise<{
        accessToken: string;
        user: {
            id: any;
            username: any;
            name: any;
            email: any;
            tenantId: any;
            tenantName: any;
            isSuperAdmin: any;
        };
    }>;
    getProfile(user: any): Promise<{
        id: string;
        username: string;
        name: string;
        email: string;
        tenantId: string;
        tenantName: string;
        isSuperAdmin: boolean;
    }>;
}
export {};
