import type { AuditLog } from './audit-log.entity';

/** Datos para crear un registro de auditoría. */
export interface CreateAuditLogDto {
  entityType: string;
  entityId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ACCESS';
  changes?: Record<string, unknown> | null;
  changedBy?: string | null;
}

/** Token de inyección para el repositorio de auditoría. */
export const AUDIT_LOG_REPOSITORY = 'AUDIT_LOG_REPOSITORY';

/** Define el método para guardar registros de auditoría. */
export interface IAuditLogRepository {
  create(dto: CreateAuditLogDto): Promise<AuditLog>;
}
