import { Inject, Injectable } from '@nestjs/common';
import {
  AUDIT_LOG_REPOSITORY,
  type IAuditLogRepository,
} from '../domain/audit-log.repository.interface';

@Injectable()
export class AuditService {
  constructor(
    @Inject(AUDIT_LOG_REPOSITORY)
    private readonly repository: IAuditLogRepository,
  ) {}

  /** Guarda un registro de auditoría en la base de datos.
   *  "changedBy" es el ID del usuario que hizo la acción (viene del JWT). */
  async log(params: {
    entityType: string;
    entityId: string;
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'ACCESS';
    changes?: Record<string, unknown> | null;
    changedBy?: string | null;
  }): Promise<void> {
    await this.repository.create({
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      changes: params.changes ?? null,
      changedBy: params.changedBy ?? null,
    });
  }
}
