import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { DepartmentService } from './department.service';
import { AuditLog } from '../../common/decorators/audit-log.decorator';

@Controller('departments')
export class DepartmentController {
  constructor(private readonly departmentService: DepartmentService) {}

  @Post()
  @AuditLog({ operationType: 'create', targetType: 'department' })
  create(@Body() createDeptDto: any) {
    return this.departmentService.create(createDeptDto);
  }

  @Get()
  findAll() {
    return this.departmentService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.departmentService.findOne(id);
  }

  @Get(':id/users')
  getDepartmentUsers(@Param('id') id: string) {
    return this.departmentService.getDepartmentUsers(id);
  }

  @Put(':id')
  @AuditLog({ operationType: 'update', targetType: 'department', targetIdParam: 'id' })
  update(@Param('id') id: string, @Body() updateDeptDto: any) {
    return this.departmentService.update(id, updateDeptDto);
  }

  @Delete(':id')
  @AuditLog({ operationType: 'delete', targetType: 'department', targetIdParam: 'id' })
  remove(@Param('id') id: string) {
    return this.departmentService.remove(id);
  }
}
