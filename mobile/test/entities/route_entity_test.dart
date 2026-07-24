import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/domain/entities/route.dart';

void main() {
  group('RouteEntity.fromJson', () {
    test('debe parsear ruta pendiente correctamente', () {
      final json = {
        'id': 'uuid-1',
        'name': 'Ruta 01',
        'description': 'Descripción de prueba',
        'zoneId': 'zone-uuid-1',
        'scheduledDate': '2026-07-01',
        'scheduledTime': '08:00',
        'status': 'pending',
        'operatorId': null,
        'updatedAt': '2026-07-01T10:00:00.000Z',
      };

      final route = RouteEntity.fromJson(json);

      expect(route.id, 'uuid-1');
      expect(route.name, 'Ruta 01');
      expect(route.description, 'Descripción de prueba');
      expect(route.zoneId, 'zone-uuid-1');
      expect(route.scheduledDate, '2026-07-01');
      expect(route.scheduledTime, '08:00');
      expect(route.status, RouteStatus.pending);
      expect(route.operatorId, isNull);
      expect(route.updatedAt, '2026-07-01T10:00:00.000Z');
    });

    test('debe parsear ruta en progreso con status in_progress', () {
      final json = {
        'id': 'uuid-2',
        'name': 'Ruta 02',
        'scheduledDate': '2026-07-01',
        'scheduledTime': '09:00',
        'status': 'in_progress',
        'operatorId': 'op-uuid',
      };

      final route = RouteEntity.fromJson(json);

      expect(route.status, RouteStatus.inProgress);
      expect(route.operatorId, 'op-uuid');
      expect(route.description, isNull);
      expect(route.zoneId, isNull);
      expect(route.updatedAt, isNull);
    });

    test('debe parsear ruta completada con status completed', () {
      final json = {
        'id': 'uuid-3',
        'name': 'Ruta 03',
        'scheduledDate': '2026-06-30',
        'scheduledTime': '10:00',
        'status': 'completed',
        'updatedAt': '2026-06-30T12:00:00.000Z',
      };

      final route = RouteEntity.fromJson(json);

      expect(route.status, RouteStatus.completed);
      expect(route.updatedAt, '2026-06-30T12:00:00.000Z');
    });

    test('debe parsear status desconocido como pending', () {
      final json = {
        'id': 'uuid-4',
        'name': 'Ruta 04',
        'scheduledDate': '2026-07-01',
        'scheduledTime': '11:00',
        'status': 'unknown_status',
      };

      final route = RouteEntity.fromJson(json);

      expect(route.status, RouteStatus.pending);
    });

    test('statusLabel debe retornar texto en español', () {
      final pending = RouteEntity(id: '1', name: 'R1', scheduledDate: '2026-07-01', scheduledTime: '08:00', status: RouteStatus.pending);
      final inProgress = RouteEntity(id: '2', name: 'R2', scheduledDate: '2026-07-01', scheduledTime: '09:00', status: RouteStatus.inProgress);
      final completed = RouteEntity(id: '3', name: 'R3', scheduledDate: '2026-06-30', scheduledTime: '10:00', status: RouteStatus.completed);

      expect(pending.statusLabel, 'Pendiente');
      expect(inProgress.statusLabel, 'En progreso');
      expect(completed.statusLabel, 'Completada');
    });
  });
}