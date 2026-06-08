import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../common/prisma/prisma.service';
export declare class AuthService {
    private prisma;
    private jwtService;
    constructor(prisma: PrismaService, jwtService: JwtService);
    login(username: string, password: string, tenantId?: string): Promise<{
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
    getCurrentUser(userId: string): Promise<{
        id: string;
        username: string;
        name: string;
        email: string;
        tenantId: string;
        tenantName: string;
        isSuperAdmin: boolean;
    }>;
}
