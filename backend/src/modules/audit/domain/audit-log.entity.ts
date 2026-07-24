import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

/** Acciones que se pueden auditar. */
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE' | 'ACCESS';

/** Registro de auditoría. Guarda quién, cuándo y qué cambió en una entidad. */
@Entity('audit_logs')
@Index(['entityType', 'entityId'])
@Index(['changedAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  entityType: string;

  @Column()
  entityId: string;

  @Column()
  action: AuditAction;

  @Column({ type: 'jsonb', nullable: true })
  changes: Record<string, unknown> | null;

  @Column({ type: 'uuid', nullable: true })
  changedBy: string | null;

  @CreateDateColumn()
  changedAt: Date;
}
