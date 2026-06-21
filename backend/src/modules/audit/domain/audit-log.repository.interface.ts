import type { AuditLog } from './audit-log.entity';

export interface CreateAuditLogDto {
  entityType: string;
  entityId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  changes?: Record<string, unknown> | null;
  changedBy?: string | null;
}

export const AUDIT_LOG_REPOSITORY = 'AUDIT_LOG_REPOSITORY';

export interface IAuditLogRepository {
  create(dto: CreateAuditLogDto): Promise<AuditLog>;
}
