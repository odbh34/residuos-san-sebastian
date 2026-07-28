import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReportStatusLogs1782335419966 implements MigrationInterface {
  name = 'AddReportStatusLogs1782335419966';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."report_status_logs_previousstatus_enum" AS ENUM('pendiente', 'en_proceso', 'resuelto')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."report_status_logs_newstatus_enum" AS ENUM('pendiente', 'en_proceso', 'resuelto')`,
    );
    await queryRunner.query(
      `CREATE TABLE "report_status_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "reportId" character varying NOT NULL, "previousStatus" "public"."report_status_logs_previousstatus_enum", "newStatus" "public"."report_status_logs_newstatus_enum" NOT NULL, "changedBy" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_578ffe0f6825207c5242aefe810" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "report_status_logs"`);
    await queryRunner.query(
      `DROP TYPE "public"."report_status_logs_newstatus_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."report_status_logs_previousstatus_enum"`,
    );
  }
}
