import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from './domain/audit-log.entity';
import { AuditLogRepository } from './infrastructure/audit-log.repository';
import { AUDIT_LOG_REPOSITORY } from './domain/audit-log.repository.interface';
import { AuditService } from './application/audit.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AuditLog])],
  providers: [
    { provide: AUDIT_LOG_REPOSITORY, useClass: AuditLogRepository },
    AuditService,
  ],
  exports: [AuditService],
})
export class AuditModule {}
