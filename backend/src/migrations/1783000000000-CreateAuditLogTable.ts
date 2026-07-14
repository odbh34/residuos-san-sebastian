import { MigrationInterface, QueryRunner } from 'typeorm';

/** Crea la tabla audit_logs con sus índices para el módulo de auditoría. */
export class CreateAuditLogTable1783000000000 implements MigrationInterface {
  name = 'CreateAuditLogTable1783000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasTable = await queryRunner.hasTable('audit_logs');
    if (!hasTable) {
      await queryRunner.query(`
        CREATE TABLE "audit_logs" (
          "id" uuid NOT NULL DEFAULT gen_random_uuid(),
          "entityType" character varying NOT NULL,
          "entityId" character varying NOT NULL,
          "action" character varying NOT NULL,
          "changes" jsonb,
          "changedBy" uuid,
          "changedAt" TIMESTAMP NOT NULL DEFAULT now(),
          CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id")
        )
      `);
      await queryRunner.query(`
        CREATE INDEX "IDX_audit_logs_entity" ON "audit_logs" ("entityType", "entityId")
      `);
      await queryRunner.query(`
        CREATE INDEX "IDX_audit_logs_changed_at" ON "audit_logs" ("changedAt")
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasTable = await queryRunner.hasTable('audit_logs');
    if (hasTable) {
      await queryRunner.query(`DROP INDEX "IDX_audit_logs_changed_at"`);
      await queryRunner.query(`DROP INDEX "IDX_audit_logs_entity"`);
      await queryRunner.query(`DROP TABLE "audit_logs"`);
    }
  }
}
