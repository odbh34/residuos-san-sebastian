import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRouteUnassignedToEnum1781451531422
  implements MigrationInterface
{
  name = 'AddRouteUnassignedToEnum1781451531422';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."notifications_type_enum" ADD VALUE IF NOT EXISTS 'route_unassigned'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // No se puede eliminar valores de un enum en PostgreSQL sin recrearlo
  }
}