import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';

// Este archivo es EXCLUSIVO para la CLI de TypeORM (migration:generate, migration:run, etc.)
// La app NestJS usa la configuración de app.module.ts
export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432'),
  username: process.env.DB_USER ?? 'residuos',
  password: process.env.DB_PASSWORD ?? 'residuos123',
  database: process.env.DB_NAME ?? 'residuos_db',
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});
