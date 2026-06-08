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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApprovalController = void 0;
const common_1 = require("@nestjs/common");
const approval_flow_service_1 = require("./approval-flow.service");
const approval_instance_service_1 = require("./approval-instance.service");
const audit_log_decorator_1 = require("../../common/decorators/audit-log.decorator");
let ApprovalController = class ApprovalController {
    constructor(flowService, instanceService) {
        this.flowService = flowService;
        this.instanceService = instanceService;
    }
    getFlows(query) {
        return this.flowService.findAll(query);
    }
    createFlow(createFlowDto) {
        return this.flowService.create(createFlowDto);
    }
    getFlow(id) {
        return this.flowService.findOne(id);
    }
    updateFlow(id, updateFlowDto) {
        return this.flowService.update(id, updateFlowDto);
    }
    deleteFlow(id) {
        return this.flowService.remove(id);
    }
    enableFlow(id) {
        return this.flowService.enable(id);
    }
    disableFlow(id) {
        return this.flowService.disable(id);
    }
    getInstances(query) {
        return this.instanceService.findAll(query);
    }
    getMyApplications(query) {
        return this.instanceService.getMyApplications(query);
    }
    getMyTodo(query) {
        return this.instanceService.getMyTodo(query);
    }
    submitApplication(submitDto) {
        return this.instanceService.submitApplication(submitDto);
    }
    getInstance(id) {
        return this.instanceService.findOne(id);
    }
    approve(id, body) {
        return this.instanceService.approve(id, body.comment);
    }
    reject(id, body) {
        return this.instanceService.reject(id, body.comment);
    }
    cancel(id, body) {
        return this.instanceService.cancel(id, body?.comment);
    }
};
exports.ApprovalController = ApprovalController;
__decorate([
    (0, common_1.Get)('flows'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "getFlows", null);
__decorate([
    (0, common_1.Post)('flows'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'create', targetType: 'approval_flow' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "createFlow", null);
__decorate([
    (0, common_1.Get)('flows/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "getFlow", null);
__decorate([
    (0, common_1.Put)('flows/:id'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'update', targetType: 'approval_flow', targetIdParam: 'id' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "updateFlow", null);
__decorate([
    (0, common_1.Delete)('flows/:id'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'delete', targetType: 'approval_flow', targetIdParam: 'id' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "deleteFlow", null);
__decorate([
    (0, common_1.Post)('flows/:id/enable'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'enable', targetType: 'approval_flow', targetIdParam: 'id' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "enableFlow", null);
__decorate([
    (0, common_1.Post)('flows/:id/disable'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'disable', targetType: 'approval_flow', targetIdParam: 'id' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "disableFlow", null);
__decorate([
    (0, common_1.Get)('instances'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "getInstances", null);
__decorate([
    (0, common_1.Get)('instances/my-apply'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "getMyApplications", null);
__decorate([
    (0, common_1.Get)('instances/my-todo'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "getMyTodo", null);
__decorate([
    (0, common_1.Post)('instances'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'submit', targetType: 'approval_instance' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "submitApplication", null);
__decorate([
    (0, common_1.Get)('instances/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "getInstance", null);
__decorate([
    (0, common_1.Post)('instances/:id/approve'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'approve', targetType: 'approval_instance', targetIdParam: 'id' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)('instances/:id/reject'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'reject', targetType: 'approval_instance', targetIdParam: 'id' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "reject", null);
__decorate([
    (0, common_1.Post)('instances/:id/cancel'),
    (0, audit_log_decorator_1.AuditLog)({ operationType: 'cancel', targetType: 'approval_instance', targetIdParam: 'id' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ApprovalController.prototype, "cancel", null);
exports.ApprovalController = ApprovalController = __decorate([
    (0, common_1.Controller)('approval'),
    __metadata("design:paramtypes", [approval_flow_service_1.ApprovalFlowService,
        approval_instance_service_1.ApprovalInstanceService])
], ApprovalController);
//# sourceMappingURL=approval.controller.js.map