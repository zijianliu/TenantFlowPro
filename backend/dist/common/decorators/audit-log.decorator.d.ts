export declare const AUDIT_LOG_KEY = "auditLog";
export interface AuditLogMetadata {
    operationType: string;
    targetType: string;
    targetIdParam?: string;
}
export declare const AuditLog: (metadata: AuditLogMetadata) => import("@nestjs/common").CustomDecorator<string>;
