import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AuthController } from '../../src/modules/auth/infrastructure/auth.controller';
import { AuthService } from '../../src/modules/auth/application/auth.service';
import { JwtStrategy } from '../../src/modules/auth/infrastructure/jwt.strategy';
import { DniQueryService } from '../../src/modules/auth/application/dni-query.service';
import { UsersModule } from '../../src/modules/users/users.module';
import { User } from '../../src/modules/users/domain/user.entity';
import { Zone } from '../../src/modules/zones/domain/zone.entity';
import { Route } from '../../src/modules/routes/domain/route.entity';
import { RouteStop } from '../../src/modules/route-stops/domain/route-stop.entity';
import { Notification } from '../../src/modules/notifications/domain/notification.entity';

describe('Auth (integration)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_HOST ?? 'localhost',
          port: Number(process.env.DB_PORT) ?? 5432,
          username: process.env.DB_USER ?? 'residuos',
          password: process.env.DB_PASSWORD ?? 'residuos123',
          database: process.env.TEST_DB_NAME ?? 'residuos_db_test',
          entities: [User, Zone, Route, RouteStop, Notification],
          synchronize: true,
        }),
        UsersModule,
        PassportModule,
        JwtModule.register({
          secret: process.env.JWT_SECRET ?? 'test-secret',
          signOptions: { expiresIn: '24h' },
        }),
      ],
      controllers: [AuthController],
      providers: [AuthService, DniQueryService, JwtStrategy],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // Nota: usa una BD separada (residuos_db_test) para no afectar datos de desarrollo.
  // Crealá con: CREATE DATABASE residuos_db_test;
  // O configurala via TEST_DB_NAME en .env
  afterEach(async () => {
    const conn = app.get(DataSource);
    await conn.query('TRUNCATE TABLE users CASCADE');
  });

  const validUser = {
    name: 'Juan Pérez',
    email: 'juan@example.com',
    password: 'correcta123',
    role: 'citizen',
  };

  describe('POST /auth/register', () => {
    it('debe registrar un nuevo usuario y retornar 201 con JWT', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send(validUser)
        .expect(201);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.email).toBe('juan@example.com');
      expect(res.body.user.role).toBe('citizen');
    });

    it('debe retornar 400 si la contraseña tiene menos de 8 caracteres', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ ...validUser, password: 'abc123' })
        .expect(400);

      expect(res.body.message).toBeDefined();
    });

    it('debe retornar 409 si el email ya está registrado', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send(validUser)
        .expect(201);

      await request(app.getHttpServer())
        .post('/auth/register')
        .send(validUser)
        .expect(409);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      await request(app.getHttpServer()).post('/auth/register').send(validUser);
    });

    it('debe iniciar sesión con credenciales válidas y retornar 200 con JWT', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: validUser.email, password: validUser.password })
        .expect(200);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.email).toBe('juan@example.com');
    });

    it('debe retornar 401 con email no registrado', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'nosoy@example.com', password: 'cualquier12' })
        .expect(401);
    });

    it('debe retornar 401 con contraseña incorrecta', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: validUser.email, password: 'contraseñamal' })
        .expect(401);
    });

    it('debe retornar 403 tras 3 intentos fallidos consecutivos (cuenta bloqueada)', async () => {
      for (let i = 0; i < 3; i++) {
        await request(app.getHttpServer())
          .post('/auth/login')
          .send({ email: validUser.email, password: 'contraseñamal' })
          .expect(401);
      }

      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: validUser.email, password: validUser.password })
        .expect(403);

      expect(res.body.message).toContain('bloqueada');
    });
  });
});
