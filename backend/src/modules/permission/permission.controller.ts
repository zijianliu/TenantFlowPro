import { Controller, Get, Post, Query } from '@nestjs/common';
import { PermissionService } from './permission.service';
import { Public } from '../../common/decorators/public.decorator';

@Controller('permissions')
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get()
  findAll(@Query() query: any) {
    return this.permissionService.findAll(query);
  }

  @Get('all')
  getAllPermissions() {
    return this.permissionService.getAllPermissions();
  }

  @Public()
  @Post('sync-default')
  syncDefaultPermissions() {
    return this.permissionService.syncDefaultPermissions();
  }
}
