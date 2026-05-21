import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNotificationColumns1779320000000 implements MigrationInterface {
    name = 'AddNotificationColumns1779320000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const hasTable = await queryRunner.hasTable("notifications");

        if (!hasTable) {
            await queryRunner.query(`
                CREATE TYPE "public"."notifications_type_enum" AS ENUM(
                    'route_assigned', 'route_started', 'route_completed'
                )
            `);
            await queryRunner.query(`
                CREATE TABLE "notifications" (
                    "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                    "title" varchar NOT NULL,
                    "body" varchar,
                    "type" "public"."notifications_type_enum",
                    "relatedId" uuid,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    CONSTRAINT "PK_notifications" PRIMARY KEY ("id")
                )
            `);
        } else {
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
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "notifications"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."notifications_type_enum"`);
    }
}