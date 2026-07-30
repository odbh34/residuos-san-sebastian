import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFcmAndNotificationPreferences1784000000000 implements MigrationInterface {
  name = 'AddFcmAndNotificationPreferences1784000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "fcm_tokens" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
      "userId" uuid NOT NULL,
      "token" character varying NOT NULL,
      "platform" character varying NOT NULL DEFAULT 'android',
      "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
      CONSTRAINT "PK_fcm_tokens" PRIMARY KEY ("id")
    )`);

    await queryRunner.query(`CREATE TABLE "notification_preferences" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
      "userId" uuid NOT NULL,
      "selectedStops" text[] NOT NULL DEFAULT '{}',
      "stopDistances" jsonb NOT NULL DEFAULT '{}',
      "scheduleChangeEnabled" boolean NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
      CONSTRAINT "PK_notification_preferences" PRIMARY KEY ("id"),
      CONSTRAINT "UQ_notification_preferences_userId" UNIQUE ("userId")
    )`);

    await queryRunner.query(
      `ALTER TYPE "notifications_type_enum" ADD VALUE IF NOT EXISTS 'vehicle_approaching'`,
    );
    await queryRunner.query(
      `ALTER TYPE "notifications_type_enum" ADD VALUE IF NOT EXISTS 'schedule_changed'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "notification_preferences"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "fcm_tokens"`);
  }
}
