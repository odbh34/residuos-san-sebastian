import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../domain/audit-log.entity';
import type {
  CreateAuditLogDto,
  IAuditLogRepository,
} from '../domain/audit-log.repository.interface';

/** Implementación del repositorio de auditoría con TypeORM. */
@Injectable()
export class AuditLogRepository implements IAuditLogRepository {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repo: Repository<AuditLog>,
  ) {}

  /** Guarda un nuevo registro de auditoría en la base de datos. */
  async create(dto: CreateAuditLogDto): Promise<AuditLog> {
    const log = this.repo.create({
      entityType: dto.entityType,
      entityId: dto.entityId,
      action: dto.action,
      changes: dto.changes ?? null,
      changedBy: dto.changedBy ?? null,
    });
    return this.repo.save(log);
  }
}
