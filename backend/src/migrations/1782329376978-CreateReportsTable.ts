import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateReportsTable1782329376978 implements MigrationInterface {
    name = 'CreateReportsTable1782329376978'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_audit_logs_entity"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_audit_logs_changed_at"`);
        await queryRunner.query(`CREATE TYPE "public"."reports_status_enum" AS ENUM('pendiente', 'en_proceso', 'resuelto')`);
        await queryRunner.query(`CREATE TABLE "reports" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "latitude" numeric(10,7) NOT NULL, "longitude" numeric(10,7) NOT NULL, "photoUrl" character varying NOT NULL, "description" character varying(300), "citizenId" uuid NOT NULL, "status" "public"."reports_status_enum" NOT NULL DEFAULT 'pendiente', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d9013193989303580053c0b5ef6" PRIMARY KEY ("id"))`);
        const hasAuditLogs = await queryRunner.hasTable('audit_logs');
        if (hasAuditLogs) {
          await queryRunner.query(`ALTER TABLE "audit_logs" DROP COLUMN "entityId"`);
          await queryRunner.query(`ALTER TABLE "audit_logs" ADD "entityId" character varying NOT NULL`);
          await queryRunner.query(`CREATE INDEX "IDX_863ad70142e6ca8c9f1a28b707" ON "audit_logs" ("changedAt") `);
          await queryRunner.query(`CREATE INDEX "IDX_13c69424c440a0e765053feb4b" ON "audit_logs" ("entityType", "entityId") `);
        }
        await queryRunner.query(`ALTER TABLE "reports" ADD CONSTRAINT "FK_1e1ebae1877e7dba4e3db648e12" FOREIGN KEY ("citizenId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "reports" DROP CONSTRAINT "FK_1e1ebae1877e7dba4e3db648e12"`);
        const hasAuditLogs = await queryRunner.hasTable('audit_logs');
        if (hasAuditLogs) {
          await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_13c69424c440a0e765053feb4b"`);
          await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_863ad70142e6ca8c9f1a28b707"`);
          await queryRunner.query(`ALTER TABLE "audit_logs" DROP COLUMN "entityId"`);
          await queryRunner.query(`ALTER TABLE "audit_logs" ADD "entityId" uuid NOT NULL`);
          await queryRunner.query(`CREATE INDEX "IDX_audit_logs_changed_at" ON "audit_logs" ("changedAt") `);
          await queryRunner.query(`CREATE INDEX "IDX_audit_logs_entity" ON "audit_logs" ("entityType", "entityId") `);
        }
        await queryRunner.query(`DROP TABLE "reports"`);
        await queryRunner.query(`DROP TYPE "public"."reports_status_enum"`);
    }

}
