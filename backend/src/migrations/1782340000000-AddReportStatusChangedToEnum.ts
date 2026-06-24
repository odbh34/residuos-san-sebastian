import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReportStatusChangedToEnum1782340000000
  implements MigrationInterface
{
  name = 'AddReportStatusChangedToEnum1782340000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."notifications_type_enum" ADD VALUE IF NOT EXISTS 'report_status_changed'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // No se puede eliminar valores de un enum en PostgreSQL sin recrearlo
  }
}
