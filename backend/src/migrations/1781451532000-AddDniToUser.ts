import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDniToUser1781451532000 implements MigrationInterface {
  name = 'AddDniToUser1781451532000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasDni = await queryRunner.hasColumn('users', 'dni');
    if (!hasDni) {
      await queryRunner.query(`
        ALTER TABLE "users"
        ADD "dni" character varying,
        ADD CONSTRAINT "UQ_users_dni" UNIQUE ("dni")
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasDni = await queryRunner.hasColumn('users', 'dni');
    if (hasDni) {
      await queryRunner.query(`
        ALTER TABLE "users"
        DROP CONSTRAINT IF EXISTS "UQ_users_dni"
      `);
      await queryRunner.query(`
        ALTER TABLE "users"
        DROP COLUMN "dni"
      `);
    }
  }
}
