import { Module } from '@nestjs/common';
import { ApprovalFlowService } from './approval-flow.service';
import { ApprovalInstanceService } from './approval-instance.service';
import { ApprovalController } from './approval.controller';

@Module({
  controllers: [ApprovalController],
  providers: [ApprovalFlowService, ApprovalInstanceService],
  exports: [ApprovalFlowService, ApprovalInstanceService],
})
export class ApprovalModule {}
