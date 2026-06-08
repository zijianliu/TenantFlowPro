import { NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
export declare class TenantInterceptor implements NestInterceptor {
    private prisma;
    constructor(prisma: PrismaService);
    intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>>;
    private loadUserPermissions;
    private loadUserRoles;
    private calculateDataScope;
    private checkIsDepartmentManager;
    private getUserDepartmentIds;
}
