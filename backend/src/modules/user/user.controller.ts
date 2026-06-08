import { Controller, Get, Post, Body, Param, Put, Delete, Query } from '@nestjs/common';
import { UserService } from './user.service';
import { AuditLog } from '../../common/decorators/audit-log.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @AuditLog({ operationType: 'create', targetType: 'user' })
  create(@Body() createUserDto: any) {
    return this.userService.create(createUserDto);
  }

  @Get()
  findAll(@Query() query: any) {
    return this.userService.findAll(query);
  }

  @Get('me')
  getCurrentUser(@CurrentUser() user: any) {
    return this.userService.findOne(user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Put(':id')
  @AuditLog({ operationType: 'update', targetType: 'user', targetIdParam: 'id' })
  update(@Param('id') id: string, @Body() updateUserDto: any) {
    return this.userService.update(id, updateUserDto);
  }

  @Delete(':id')
  @AuditLog({ operationType: 'delete', targetType: 'user', targetIdParam: 'id' })
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }

  @Get(':id/permissions')
  getUserPermissions(@Param('id') id: string) {
    return this.userService.getUserPermissions(id);
  }
}
