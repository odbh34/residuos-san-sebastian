import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNotificationColumns1779320000000 implements MigrationInterface {
    name = 'AddNotificationColumns1779320000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "notifications" ALTER COLUMN "body" DROP NOT NULL`);

        const hasType = await queryRunner.hasColumn("notifications", "type");
        if (!hasType) {
            await queryRunner.query(`
                CREATE TYPE "public"."notifications_type_enum" AS ENUM(
                    'route_assigned', 'route_started', 'route_completed'
                )
            `);
            await queryRunner.query(`
                ALTER TABLE "notifications"
                ADD "type" "public"."notifications_type_enum"
            `);
        }

        const hasRelatedId = await queryRunner.hasColumn("notifications", "relatedId");
        if (!hasRelatedId) {
            await queryRunner.query(`
                ALTER TABLE "notifications"
                ADD "relatedId" uuid
            `);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "notifications" DROP COLUMN "relatedId"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP COLUMN "type"`);
        await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
        await queryRunner.query(`ALTER TABLE "notifications" ALTER COLUMN "body" SET NOT NULL`);
    }
}
