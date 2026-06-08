"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditInterceptor = void 0;
const common_1 = require("@nestjs/common");
const operators_1 = require("rxjs/operators");
const core_1 = require("@nestjs/core");
const audit_log_decorator_1 = require("../decorators/audit-log.decorator");
const prisma_service_1 = require("../prisma/prisma.service");
const tenant_context_1 = require("../context/tenant-context");
let AuditInterceptor = class AuditInterceptor {
    constructor(reflector, prisma) {
        this.reflector = reflector;
        this.prisma = prisma;
    }
    intercept(context, next) {
        const auditMetadata = this.reflector.get(audit_log_decorator_1.AUDIT_LOG_KEY, context.getHandler());
        if (!auditMetadata) {
            return next.handle();
        }
        const request = context.switchToHttp().getRequest();
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const beforeData = { ...request.body };
        return next.handle().pipe((0, operators_1.tap)(async (response) => {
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
                        beforeData: beforeData,
                        afterData: response?.data || response,
                        ip: request.ip,
                        userAgent: request.headers['user-agent'],
                    },
                });
            }
            catch (error) {
                console.error('Failed to create audit log:', error);
            }
        }));
    }
    extractTargetId(request, metadata, response) {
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
};
exports.AuditInterceptor = AuditInterceptor;
exports.AuditInterceptor = AuditInterceptor = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        prisma_service_1.PrismaService])
], AuditInterceptor);
//# sourceMappingURL=audit.interceptor.js.map