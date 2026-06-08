import { Controller, Get, Post, Body, Param, Put, Delete, Query } from '@nestjs/common';
import { RoleService } from './role.service';
import { AuditLog } from '../../common/decorators/audit-log.decorator';

@Controller('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post()
  @AuditLog({ operationType: 'create', targetType: 'role' })
  create(@Body() createRoleDto: any) {
    return this.roleService.create(createRoleDto);
  }

  @Get()
  findAll(@Query() query: any) {
    return this.roleService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.roleService.findOne(id);
  }

  @Put(':id')
  @AuditLog({ operationType: 'update', targetType: 'role', targetIdParam: 'id' })
  update(@Param('id') id: string, @Body() updateRoleDto: any) {
    return this.roleService.update(id, updateRoleDto);
  }

  @Delete(':id')
  @AuditLog({ operationType: 'delete', targetType: 'role', targetIdParam: 'id' })
  remove(@Param('id') id: string) {
    return this.roleService.remove(id);
  }

  @Post(':roleId/users/:userId')
  @AuditLog({ operationType: 'assign', targetType: 'role' })
  assignRoleToUser(@Param('userId') userId: string, @Param('roleId') roleId: string) {
    return this.roleService.assignRoleToUser(userId, roleId);
  }

  @Delete(':roleId/users/:userId')
  @AuditLog({ operationType: 'unassign', targetType: 'role' })
  removeRoleFromUser(@Param('userId') userId: string, @Param('roleId') roleId: string) {
    return this.roleService.removeRoleFromUser(userId, roleId);
  }
}
