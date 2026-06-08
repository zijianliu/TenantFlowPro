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
exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../common/prisma/prisma.service");
const tenant_context_1 = require("../../common/context/tenant-context");
const pagination_1 = require("../../common/utils/pagination");
let AuditService = class AuditService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async findAll(query = {}) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const { page, pageSize, operationType, targetType, operatorId, keyword, startTime, endTime } = query;
        const pagination = (0, pagination_1.parsePagination)(page, pageSize, { defaultPageSize: 20 });
        const where = {};
        if (ctx?.isSuperAdmin) {
        }
        else if (ctx?.tenantId) {
            where.tenantId = ctx.tenantId;
        }
        else {
            throw new common_1.ForbiddenException('无权访问审计日志');
        }
        if (operationType) {
            where.operationType = operationType;
        }
        if (targetType) {
            where.targetType = targetType;
        }
        if (operatorId) {
            where.operatorId = operatorId;
        }
        if (startTime || endTime) {
            where.createdAt = {};
            if (startTime)
                where.createdAt.gte = new Date(startTime);
            if (endTime)
                where.createdAt.lte = new Date(endTime);
        }
        const [total, list] = await Promise.all([
            this.prisma.auditLog.count({ where }),
            this.prisma.auditLog.findMany({
                where,
                skip: pagination.skip,
                take: pagination.take,
                orderBy: { createdAt: 'desc' },
            }),
        ]);
        return { total, list, page: pagination.page, pageSize: pagination.pageSize };
    }
    async findOne(id) {
        const ctx = tenant_context_1.TenantContextHolder.getContext();
        const where = { id };
        if (!ctx?.isSuperAdmin) {
            where.tenantId = ctx?.tenantId;
        }
        const log = await this.prisma.auditLog.findFirst({ where });
        if (!log) {
            throw new common_1.ForbiddenException('无权访问该日志');
        }
        return log;
    }
    async createLog(logData) {
        return this.prisma.auditLog.create({
            data: logData,
        });
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AuditService);
//# sourceMappingURL=audit.service.js.map