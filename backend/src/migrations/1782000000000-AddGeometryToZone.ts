import { MigrationInterface, QueryRunner } from 'typeorm';

/** Agrega la columna "geometry" (jsonb) a la tabla zones para almacenar polígonos GeoJSON. */
export class AddGeometryToZone1782000000000 implements MigrationInterface {
  name = 'AddGeometryToZone1782000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('zones', 'geometry');
    if (!hasColumn) {
      await queryRunner.query(`
        ALTER TABLE "zones"
        ADD "geometry" jsonb
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('zones', 'geometry');
    if (hasColumn) {
      await queryRunner.query(`
        ALTER TABLE "zones"
        DROP COLUMN "geometry"
      `);
    }
  }
}
