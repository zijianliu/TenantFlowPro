import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { AUDIT_LOG_KEY, AuditLogMetadata } from '../decorators/audit-log.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContextHolder } from '../context/tenant-context';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const auditMetadata = this.reflector.get<AuditLogMetadata>(
      AUDIT_LOG_KEY,
      context.getHandler(),
    );

    if (!auditMetadata) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const ctx = TenantContextHolder.getContext();
    const beforeData = { ...request.body };

    return next.handle().pipe(
      tap(async (response) => {
        try {
          const targetId = this.extractTargetId(request, auditMetadata, response);
          
          await this.prisma.auditLog.create({
            data: {
              tenantId: ctx?.tenantId || request.user?.tenantId,
              operatorId: ctx?.userId || request.user?.userId,
              operatorName: request.user?.name || 'system',
              operationType: auditMetadata.operationType,
              targetType: auditMetadata.targetType,
              targetId: targetId || '',
              beforeData: beforeData as any,
              afterData: response?.data || response as any,
              ip: request.ip,
              userAgent: request.headers['user-agent'],
            },
          });
        } catch (error) {
          console.error('Failed to create audit log:', error);
        }
      }),
    );
  }

  private extractTargetId(request: any, metadata: AuditLogMetadata, response: any): string {
    if (metadata.targetIdParam) {
      return request.params[metadata.targetIdParam] || '';
    }
    if (response?.data?.id) {
      return response.data.id;
    }
    if (response?.id) {
      return response.id;
    }
    if (request.params?.id) {
      return request.params.id;
    }
    return '';
  }
}
