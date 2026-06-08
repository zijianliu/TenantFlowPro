import { Controller, Get, Post, Body, Param, Query, Put, Delete } from '@nestjs/common';
import { ApprovalFlowService } from './approval-flow.service';
import { ApprovalInstanceService } from './approval-instance.service';
import { AuditLog } from '../../common/decorators/audit-log.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('approval')
export class ApprovalController {
  constructor(
    private readonly flowService: ApprovalFlowService,
    private readonly instanceService: ApprovalInstanceService,
  ) {}

  @Get('flows')
  getFlows(@Query() query: any) {
    return this.flowService.findAll(query);
  }

  @Post('flows')
  @AuditLog({ operationType: 'create', targetType: 'approval_flow' })
  createFlow(@Body() createFlowDto: any) {
    return this.flowService.create(createFlowDto);
  }

  @Get('flows/:id')
  getFlow(@Param('id') id: string) {
    return this.flowService.findOne(id);
  }

  @Put('flows/:id')
  @AuditLog({ operationType: 'update', targetType: 'approval_flow', targetIdParam: 'id' })
  updateFlow(@Param('id') id: string, @Body() updateFlowDto: any) {
    return this.flowService.update(id, updateFlowDto);
  }

  @Delete('flows/:id')
  @AuditLog({ operationType: 'delete', targetType: 'approval_flow', targetIdParam: 'id' })
  deleteFlow(@Param('id') id: string) {
    return this.flowService.remove(id);
  }

  @Post('flows/:id/enable')
  @AuditLog({ operationType: 'enable', targetType: 'approval_flow', targetIdParam: 'id' })
  enableFlow(@Param('id') id: string) {
    return this.flowService.enable(id);
  }

  @Post('flows/:id/disable')
  @AuditLog({ operationType: 'disable', targetType: 'approval_flow', targetIdParam: 'id' })
  disableFlow(@Param('id') id: string) {
    return this.flowService.disable(id);
  }

  @Get('instances')
  getInstances(@Query() query: any) {
    return this.instanceService.findAll(query);
  }

  @Get('instances/my-apply')
  getMyApplications(@Query() query: any) {
    return this.instanceService.getMyApplications(query);
  }

  @Get('instances/my-todo')
  getMyTodo(@Query() query: any) {
    return this.instanceService.getMyTodo(query);
  }

  @Post('instances')
  @AuditLog({ operationType: 'submit', targetType: 'approval_instance' })
  submitApplication(@Body() submitDto: any) {
    return this.instanceService.submitApplication(submitDto);
  }

  @Get('instances/:id')
  getInstance(@Param('id') id: string) {
    return this.instanceService.findOne(id);
  }

  @Post('instances/:id/approve')
  @AuditLog({ operationType: 'approve', targetType: 'approval_instance', targetIdParam: 'id' })
  approve(@Param('id') id: string, @Body() body: any) {
    return this.instanceService.approve(id, body.comment);
  }

  @Post('instances/:id/reject')
  @AuditLog({ operationType: 'reject', targetType: 'approval_instance', targetIdParam: 'id' })
  reject(@Param('id') id: string, @Body() body: any) {
    return this.instanceService.reject(id, body.comment);
  }

  @Post('instances/:id/cancel')
  @AuditLog({ operationType: 'cancel', targetType: 'approval_instance', targetIdParam: 'id' })
  cancel(@Param('id') id: string, @Body() body: any) {
    return this.instanceService.cancel(id, body?.comment);
  }
}
