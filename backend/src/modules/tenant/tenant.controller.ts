import { Controller, Get, Post, Body, Param, Put, Delete, Query, UseGuards } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { AuditLog } from '../../common/decorators/audit-log.decorator';
import { Public } from '../../common/decorators/public.decorator';

@Controller('tenants')
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Post()
  @AuditLog({ operationType: 'create', targetType: 'tenant' })
  create(@Body() createTenantDto: any) {
    return this.tenantService.create(createTenantDto);
  }

  @Get()
  findAll(@Query() query: any) {
    return this.tenantService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tenantService.findOne(id);
  }

  @Put(':id')
  @AuditLog({ operationType: 'update', targetType: 'tenant', targetIdParam: 'id' })
  update(@Param('id') id: string, @Body() updateTenantDto: any) {
    return this.tenantService.update(id, updateTenantDto);
  }

  @Delete(':id')
  @AuditLog({ operationType: 'delete', targetType: 'tenant', targetIdParam: 'id' })
  remove(@Param('id') id: string) {
    return this.tenantService.remove(id);
  }
}
