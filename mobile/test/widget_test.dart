import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/domain/entities/route.dart';
import 'package:mobile/ui/screens/operator_dashboard_screen.dart';
import 'package:mobile/infrastructure/service_locator.dart';

void main() {
  testWidgets('OperatorDashboardScreen se construye sin errores', (tester) async {
    ServiceLocator.setup();

    await tester.pumpWidget(
      MaterialApp(
        navigatorObservers: [routeObserver],
        home: const OperatorDashboardScreen(),
      ),
    );

    expect(find.byType(OperatorDashboardScreen), findsOneWidget);
  });

  test('RouteEntity factory fromJson maneja todos los campos', () {
    final json = {
      'id': 'test-id',
      'name': 'Ruta de Prueba',
      'description': 'Desc',
      'zoneId': 'zone-1',
      'scheduledDate': '2026-07-15',
      'scheduledTime': '14:30',
      'status': 'in_progress',
      'operatorId': 'op-1',
      'updatedAt': '2026-07-15T14:30:00Z',
    };

    final route = RouteEntity.fromJson(json);

    expect(route.id, 'test-id');
    expect(route.name, 'Ruta de Prueba');
    expect(route.description, 'Desc');
    expect(route.zoneId, 'zone-1');
    expect(route.scheduledDate, '2026-07-15');
    expect(route.scheduledTime, '14:30');
    expect(route.status, RouteStatus.inProgress);
    expect(route.operatorId, 'op-1');
    expect(route.updatedAt, '2026-07-15T14:30:00Z');
  });

  test('RouteEntity fromJson con valores null por defecto', () {
    final json = {
      'id': 'test-id',
      'name': 'Ruta Mínima',
      'scheduledDate': '2026-07-15',
      'scheduledTime': '08:00',
      'status': 'pending',
    };

    final route = RouteEntity.fromJson(json);

    expect(route.id, 'test-id');
    expect(route.description, isNull);
    expect(route.zoneId, isNull);
    expect(route.operatorId, isNull);
    expect(route.updatedAt, isNull);
    expect(route.status, RouteStatus.pending);
  });

  test('RouteEntity statusLabel muestra texto correcto por estado', () {
    expect(
      RouteEntity(id: '1', name: 'R1', scheduledDate: '2026-07-15', scheduledTime: '08:00', status: RouteStatus.pending).statusLabel,
      'Pendiente',
    );
    expect(
      RouteEntity(id: '1', name: 'R1', scheduledDate: '2026-07-15', scheduledTime: '08:00', status: RouteStatus.inProgress).statusLabel,
      'En progreso',
    );
    expect(
      RouteEntity(id: '1', name: 'R1', scheduledDate: '2026-07-15', scheduledTime: '08:00', status: RouteStatus.completed).statusLabel,
      'Completada',
    );
  });

  test('RouteStatus se parsea correctamente a través de fromJson', () {
    expect(RouteEntity.fromJson({'id': '1', 'name': 'R', 'scheduledDate': '2026-07-15', 'scheduledTime': '08:00', 'status': 'pending'}).status, RouteStatus.pending);
    expect(RouteEntity.fromJson({'id': '1', 'name': 'R', 'scheduledDate': '2026-07-15', 'scheduledTime': '08:00', 'status': 'in_progress'}).status, RouteStatus.inProgress);
    expect(RouteEntity.fromJson({'id': '1', 'name': 'R', 'scheduledDate': '2026-07-15', 'scheduledTime': '08:00', 'status': 'completed'}).status, RouteStatus.completed);
    expect(RouteEntity.fromJson({'id': '1', 'name': 'R', 'scheduledDate': '2026-07-15', 'scheduledTime': '08:00', 'status': 'unknown'}).status, RouteStatus.pending);
  });
}