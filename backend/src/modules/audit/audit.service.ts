import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { TenantContextHolder } from '../../common/context/tenant-context';
import { parsePagination } from '../../common/utils/pagination';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: any = {}) {
    const ctx = TenantContextHolder.getContext();
    const { page, pageSize, operationType, targetType, operatorId, keyword, startTime, endTime } = query;
    const pagination = parsePagination(page, pageSize, { defaultPageSize: 20 });

    const where: any = {};
    
    if (ctx?.isSuperAdmin) {
    } else if (ctx?.tenantId) {
      where.tenantId = ctx.tenantId;
    } else {
      throw new ForbiddenException('无权访问审计日志');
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
      if (startTime) where.createdAt.gte = new Date(startTime);
      if (endTime) where.createdAt.lte = new Date(endTime);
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

  async findOne(id: string) {
    const ctx = TenantContextHolder.getContext();

    const where: any = { id };
    if (!ctx?.isSuperAdmin) {
      where.tenantId = ctx?.tenantId;
    }

    const log = await this.prisma.auditLog.findFirst({ where });

    if (!log) {
      throw new ForbiddenException('无权访问该日志');
    }

    return log;
  }

  async createLog(logData: any) {
    return this.prisma.auditLog.create({
      data: logData,
    });
  }
}
