import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { EventEmitterModule } from '@nestjs/event-emitter';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { RoutesModule } from '../../src/modules/routes/routes.module';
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
import { RoutesService } from '../../src/modules/routes/application/routes.service';

describe('Routes (integration)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let operatorToken: string;
  let operatorId: string;
  let adminId: string;
  let routeId: string;
  let routesService: RoutesService;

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
        RoutesModule,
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

    routesService = app.get(RoutesService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    const conn = app.get(DataSource);
    await conn.query('TRUNCATE TABLE users CASCADE');
    await conn.query('TRUNCATE TABLE routes CASCADE');
    await conn.query('TRUNCATE TABLE audit_logs CASCADE');

    const adminRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Admin',
        email: 'admin@test.com',
        password: 'adminpass123',
        role: 'admin',
      })
      .expect(201);
    adminToken = adminRes.body.access_token;
    adminId = adminRes.body.user.id;

    const opRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Operador 1',
        email: 'operador@test.com',
        password: 'operator123',
        role: 'operator',
      })
      .expect(201);
    operatorToken = opRes.body.access_token;
    operatorId = opRes.body.user.id;
  });

  describe('GET /routes (público)', () => {
    it('debe retornar lista vacía de rutas', async () => {
      const res = await request(app.getHttpServer()).get('/routes').expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(0);
    });
  });

  describe('POST /routes (admin)', () => {
    it('debe crear una ruta', async () => {
      const res = await request(app.getHttpServer())
        .post('/routes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Ruta 01',
          scheduledDate: '2026-07-15',
          scheduledTime: '08:00',
        })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.name).toBe('Ruta 01');
      expect(res.body.status).toBe('pending');
      routeId = res.body.id;
    });

    it('debe retornar 401 sin token', async () => {
      await request(app.getHttpServer())
        .post('/routes')
        .send({
          name: 'Ruta',
          scheduledDate: '2026-07-15',
          scheduledTime: '08:00',
        })
        .expect(401);
    });

    it('debe retornar 403 con token de operador', async () => {
      await request(app.getHttpServer())
        .post('/routes')
        .set('Authorization', `Bearer ${operatorToken}`)
        .send({
          name: 'Ruta',
          scheduledDate: '2026-07-15',
          scheduledTime: '08:00',
        })
        .expect(403);
    });
  });

  describe('GET /routes/operator/my-route (operador)', () => {
    it('debe retornar 404 si no hay ruta asignada para hoy', async () => {
      await request(app.getHttpServer())
        .get('/routes/operator/my-route')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(404);
    });

    it('debe retornar 401 sin token', async () => {
      await request(app.getHttpServer())
        .get('/routes/operator/my-route')
        .expect(401);
    });

    it('debe retornar 403 con token de admin', async () => {
      await request(app.getHttpServer())
        .get('/routes/operator/my-route')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);
    });
  });

  describe('GET /routes/operator/today (operador)', () => {
    it('debe retornar rutas del operador para hoy (vacío)', async () => {
      const res = await request(app.getHttpServer())
        .get('/routes/operator/today')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('debe retornar rutas con filtro de fecha', async () => {
      const res = await request(app.getHttpServer())
        .get('/routes/operator/today?date=2026-07-20')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('debe registrar acceso en audit_log', async () => {
      await request(app.getHttpServer())
        .get('/routes/operator/today')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      const conn = app.get(DataSource);
      const logs = await conn.query(
        'SELECT * FROM audit_logs WHERE "entityType" = $1 AND "changedBy" = $2',
        ['dashboard', operatorId],
      );
      expect(logs.length).toBeGreaterThanOrEqual(1);
      expect(logs[0].action).toBe('ACCESS');
    });
  });

  describe('GET /routes/operator/history (operador)', () => {
    it('debe retornar historial vacío', async () => {
      const res = await request(app.getHttpServer())
        .get('/routes/operator/history')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(0);
    });
  });

  describe('GET /routes/operator/upcoming (operador)', () => {
    it('debe retornar próximas rutas vacío', async () => {
      const res = await request(app.getHttpServer())
        .get('/routes/operator/upcoming')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(0);
    });
  });

  describe('Ciclo completo: asignar, iniciar, finalizar ruta', () => {
    let createdRouteId: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/routes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Ruta Completa',
          scheduledDate: new Date().toISOString().substring(0, 10),
          scheduledTime: '08:00',
        })
        .expect(201);
      createdRouteId = res.body.id;
    });

    it('debe asignar operador, luego iniciar y finalizar ruta', async () => {
      const assignRes = await request(app.getHttpServer())
        .patch(`/routes/${createdRouteId}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ operatorId })
        .expect(200);

      expect(assignRes.body.operatorId).toBe(operatorId);

      const startRes = await request(app.getHttpServer())
        .patch(`/routes/${createdRouteId}/start`)
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(startRes.body.status).toBe('in_progress');

      const finishRes = await request(app.getHttpServer())
        .patch(`/routes/${createdRouteId}/finish`)
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(finishRes.body.status).toBe('completed');
    });

    it('debe retornar la ruta en /operator/today (misma fecha)', async () => {
      await request(app.getHttpServer())
        .patch(`/routes/${createdRouteId}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ operatorId })
        .expect(200);

      const todayRes = await request(app.getHttpServer())
        .get('/routes/operator/today')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(todayRes.body.some((r: any) => r.id === createdRouteId)).toBe(
        true,
      );
    });

    it('debe retornar la ruta completada en /operator/history', async () => {
      await request(app.getHttpServer())
        .patch(`/routes/${createdRouteId}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ operatorId })
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/routes/${createdRouteId}/start`)
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/routes/${createdRouteId}/finish`)
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      const historyRes = await request(app.getHttpServer())
        .get('/routes/operator/history')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(historyRes.body.some((r: any) => r.id === createdRouteId)).toBe(
        true,
      );
      expect(historyRes.body[0].status).toBe('completed');
    });

    it('debe mostrar la ruta en /operator/upcoming si es futura', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 3);
      const futureStr = futureDate.toISOString().substring(0, 10);

      const futureRes = await request(app.getHttpServer())
        .post('/routes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Ruta Futura',
          scheduledDate: futureStr,
          scheduledTime: '10:00',
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/routes/${futureRes.body.id}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ operatorId })
        .expect(200);

      const upcomingRes = await request(app.getHttpServer())
        .get('/routes/operator/upcoming')
        .set('Authorization', `Bearer ${operatorToken}`)
        .expect(200);

      expect(
        upcomingRes.body.some((r: any) => r.id === futureRes.body.id),
      ).toBe(true);
    });
  });

  describe('PATCH /routes/:id/unassign (admin)', () => {
    it('debe desasignar operador de una ruta', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/routes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Ruta Desasignar',
          scheduledDate: '2026-07-15',
          scheduledTime: '08:00',
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/routes/${createRes.body.id}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ operatorId })
        .expect(200);

      const unassignRes = await request(app.getHttpServer())
        .patch(`/routes/${createRes.body.id}/unassign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(unassignRes.body.operatorId).toBeNull();
      expect(unassignRes.body.status).toBe('pending');
    });
  });

  describe('GET /routes/:id/assignment-history (admin)', () => {
    it('debe retornar historial de asignaciones', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/routes')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Ruta Historial',
          scheduledDate: '2026-07-15',
          scheduledTime: '08:00',
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/routes/${createRes.body.id}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ operatorId })
        .expect(200);

      // Crear notificación manualmente (el event handler no está en el módulo de test)
      const conn = app.get(DataSource);
      await conn.query(
        `INSERT INTO notifications (id, "userId", type, title, body, "relatedId", "isRead", "createdAt")
         VALUES ($1, $2, 'route_assigned', 'Test', 'Test', $3, false, NOW())`,
        ['00000000-0000-0000-0000-000000000001', operatorId, createRes.body.id],
      );

      const historyRes = await request(app.getHttpServer())
        .get(`/routes/${createRes.body.id}/assignment-history`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(historyRes.body)).toBe(true);
      expect(historyRes.body.length).toBeGreaterThanOrEqual(1);
      expect(historyRes.body[0].type).toBe('route_assigned');
    });
  });
});
