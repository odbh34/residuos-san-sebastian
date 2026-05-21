import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMissingNotificationColumns1779330000000 implements MigrationInterface {
    name = 'AddMissingNotificationColumns1779330000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const hasUserId = await queryRunner.hasColumn("notifications", "userId");
        if (!hasUserId) {
            await queryRunner.query(`
                ALTER TABLE "notifications"
                ADD "userId" uuid NOT NULL
            `);
        }

        const hasData = await queryRunner.hasColumn("notifications", "data");
        if (!hasData) {
            await queryRunner.query(`
                ALTER TABLE "notifications"
                ADD "data" jsonb
            `);
        }

        const hasIsRead = await queryRunner.hasColumn("notifications", "isRead");
        if (!hasIsRead) {
            await queryRunner.query(`
                ALTER TABLE "notifications"
                ADD "isRead" boolean NOT NULL DEFAULT false
            `);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "notifications" DROP COLUMN IF EXISTS "isRead"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP COLUMN IF EXISTS "data"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP COLUMN IF EXISTS "userId"`);
    }
}