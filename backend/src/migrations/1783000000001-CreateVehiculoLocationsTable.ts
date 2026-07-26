import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateVehiculoLocationsTable1783000000001 implements MigrationInterface {
    name = 'CreateVehiculoLocationsTable1783000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "vehiculo_locations" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "routeId" uuid NOT NULL,
            "latitude" double precision NOT NULL,
            "longitude" double precision NOT NULL,
            "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_vehiculo_locations" PRIMARY KEY ("id")
        )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "vehiculo_locations"`);
    }
}
