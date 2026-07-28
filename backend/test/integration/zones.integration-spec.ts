import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ZonesModule } from '../../src/modules/zones/zones.module';
import { AuditModule } from '../../src/modules/audit/audit.module';
import { AuthController } from '../../src/modules/auth/infrastructure/auth.controller';
import { AuthService } from '../../src/modules/auth/application/auth.service';
import { DniQueryService } from '../../src/modules/auth/application/dni-query.service';
import { JwtStrategy } from '../../src/modules/auth/infrastructure/jwt.strategy';
import { UsersModule } from '../../src/modules/users/users.module';
import { User } from '../../src/modules/users/domain/user.entity';
import { Zone } from '../../src/modules/zones/domain/zone.entity';
import { Route } from '../../src/modules/routes/domain/route.entity';
import { RouteStop } from '../../src/modules/route-stops/domain/route-stop.entity';
import { Notification } from '../../src/modules/notifications/domain/notification.entity';
import { AuditLog } from '../../src/modules/audit/domain/audit-log.entity';

describe('Zones (integration)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let zoneId: string;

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
          entities: [User, Zone, Route, RouteStop, Notification, AuditLog],
          synchronize: true,
        }),
        UsersModule,
        EventEmitterModule.forRoot(),
        ZonesModule,
        AuditModule,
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

  beforeEach(async () => {
    const conn = app.get(DataSource);
    await conn.query('TRUNCATE TABLE users CASCADE');
    await conn.query('TRUNCATE TABLE zones CASCADE');

    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Admin',
        email: 'admin@test.com',
        password: 'adminpass123',
        role: 'admin',
      })
      .expect(201);

    adminToken = res.body.access_token;
  });

  describe('POST /zones', () => {
    const validZone = {
      number: 1,
      name: 'Zona 01',
      collectionDays: 'Lunes, Miércoles, Viernes',
      collectionTime: '08:00',
      shift: 'morning',
      neighborhoods: ['Barrio Centro'],
    };

    it('debe crear una zona y retornar 201', async () => {
      const res = await request(app.getHttpServer())
        .post('/zones')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validZone)
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.number).toBe(1);
      expect(res.body.name).toBe('Zona 01');
      zoneId = res.body.id;
    });

    it('debe retornar 409 si el número de zona ya existe', async () => {
      await request(app.getHttpServer())
        .post('/zones')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validZone)
        .expect(201);

      await request(app.getHttpServer())
        .post('/zones')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validZone)
        .expect(409);
    });
  });

  describe('GET /zones', () => {
    it('debe retornar lista de zonas con 200', async () => {
      await request(app.getHttpServer())
        .post('/zones')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          number: 1,
          name: 'Zona 01',
          collectionDays: 'Lunes',
          collectionTime: '08:00',
          shift: 'morning',
          neighborhoods: ['Centro'],
        })
        .expect(201);

      const res = await request(app.getHttpServer()).get('/zones').expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
      expect(res.body[0].number).toBe(1);
    });
  });

  describe('GET /zones/:id', () => {
    it('debe retornar una zona por ID con 200', async () => {
      const created = await request(app.getHttpServer())
        .post('/zones')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          number: 2,
          name: 'Zona 02',
          collectionDays: 'Martes, Jueves',
          collectionTime: '10:00',
          shift: 'afternoon',
          neighborhoods: ['Norte'],
        })
        .expect(201);

      const res = await request(app.getHttpServer())
        .get(`/zones/${created.body.id}`)
        .expect(200);

      expect(res.body.id).toBe(created.body.id);
      expect(res.body.number).toBe(2);
    });

    it('debe retornar 404 si la zona no existe', async () => {
      await request(app.getHttpServer())
        .get('/zones/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });
  });

  describe('PATCH /zones/:id', () => {
    it('debe actualizar una zona y retornar 200', async () => {
      const created = await request(app.getHttpServer())
        .post('/zones')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          number: 3,
          name: 'Zona 03',
          collectionDays: 'Lunes',
          collectionTime: '08:00',
          shift: 'morning',
          neighborhoods: ['Sur'],
        })
        .expect(201);

      const res = await request(app.getHttpServer())
        .patch(`/zones/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Zona 03 Editada' })
        .expect(200);

      expect(res.body.name).toBe('Zona 03 Editada');
    });
  });

  describe('DELETE /zones/:id', () => {
    it('debe eliminar una zona sin rutas activas y retornar 204', async () => {
      const created = await request(app.getHttpServer())
        .post('/zones')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          number: 4,
          name: 'Zona 04',
          collectionDays: 'Viernes',
          collectionTime: '06:00',
          shift: 'morning',
          neighborhoods: ['Este'],
        })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/zones/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);
    });
  });
});
