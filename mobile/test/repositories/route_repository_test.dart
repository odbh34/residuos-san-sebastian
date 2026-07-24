import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/domain/entities/route.dart';
import 'package:mobile/domain/repositories/i_route_repository.dart';
import 'package:mobile/infrastructure/repositories/route_repository.dart';
import 'package:mobile/infrastructure/http/api_client.dart';
import 'package:mobile/infrastructure/auth/token_storage.dart';

class _MockApiClient extends ApiClient {
  final Map<String, dynamic> _responses;

  _MockApiClient(this._responses);

  @override
  Future<dynamic> get(String path, {String? token}) async {
    if (_responses.containsKey(path)) return _responses[path]!;
    throw Exception('Unexpected GET $path');
  }

  @override
  Future<dynamic> patch(String path, {String? token, Map<String, dynamic>? body}) async {
    if (_responses.containsKey(path)) return _responses[path]!;
    throw Exception('Unexpected PATCH $path');
  }
}

class _MockTokenStorage extends TokenStorage {
  @override
  Future<String?> getToken() async => 'mock-token';
}

void main() {
  late _MockTokenStorage storage;
  late List<Map<String, dynamic>> mockRoutesJson;
  late Map<String, dynamic> mockSingleRouteJson;

  setUp(() {
    storage = _MockTokenStorage();
    mockRoutesJson = [
      {
        'id': 'r1',
        'name': 'Ruta 01',
        'scheduledDate': '2026-07-01',
        'scheduledTime': '08:00',
        'status': 'pending',
      },
      {
        'id': 'r2',
        'name': 'Ruta 02',
        'scheduledDate': '2026-07-01',
        'scheduledTime': '09:00',
        'status': 'in_progress',
      },
    ];
    mockSingleRouteJson = {
      'id': 'r1',
      'name': 'Mi Ruta',
      'scheduledDate': '2026-07-01',
      'scheduledTime': '08:00',
      'status': 'pending',
      'operatorId': 'op-uuid',
    };
  });

  group('RouteRepository', () {
    test('findMyRoutesToday debe retornar lista de rutas', () async {
      final client = _MockApiClient({
        '/routes/operator/today': mockRoutesJson,
      });
      final repo = RouteRepository(client, storage);

      final routes = await repo.findMyRoutesToday();

      expect(routes.length, 2);
      expect(routes[0].name, 'Ruta 01');
      expect(routes[1].status, RouteStatus.inProgress);
    });

    test('findMyRoute debe retornar una sola ruta', () async {
      final client = _MockApiClient({
        '/routes/operator/my-route': mockSingleRouteJson,
      });
      final repo = RouteRepository(client, storage);

      final route = await repo.findMyRoute();

      expect(route.id, 'r1');
      expect(route.name, 'Mi Ruta');
      expect(route.operatorId, 'op-uuid');
    });

    test('findMyHistory debe retornar rutas completadas', () async {
      final completedJson = [
        {'id': 'r3', 'name': 'Ruta Completada', 'scheduledDate': '2026-06-30', 'scheduledTime': '10:00', 'status': 'completed', 'updatedAt': '2026-06-30T12:00:00Z'},
      ];
      final client = _MockApiClient({
        '/routes/operator/history': completedJson,
      });
      final repo = RouteRepository(client, storage);

      final history = await repo.findMyHistory();

      expect(history.length, 1);
      expect(history[0].name, 'Ruta Completada');
      expect(history[0].status, RouteStatus.completed);
    });

    test('findMyHistory con límite debe incluir ?limit en la URL', () async {
      final client = _MockApiClient({
        '/routes/operator/history?limit=3': [],
      });
      final repo = RouteRepository(client, storage);

      final history = await repo.findMyHistory(limit: 3);

      expect(history, isEmpty);
    });

    test('findMyUpcoming debe retornar próximas rutas', () async {
      final client = _MockApiClient({
        '/routes/operator/upcoming': mockRoutesJson,
      });
      final repo = RouteRepository(client, storage);

      final upcoming = await repo.findMyUpcoming();

      expect(upcoming.length, 2);
    });

    test('findMyRoutesByDate debe llamar con fecha específica', () async {
      final client = _MockApiClient({
        '/routes/operator/today?date=2026-07-05': [mockRoutesJson.first],
      });
      final repo = RouteRepository(client, storage);

      final routes = await repo.findMyRoutesByDate('2026-07-05');

      expect(routes.length, 1);
      expect(routes[0].name, 'Ruta 01');
    });

    test('start debe llamar PATCH /routes/:id/start', () async {
      final client = _MockApiClient({
        '/routes/r1/start': {...mockSingleRouteJson, 'status': 'in_progress'},
      });
      final repo = RouteRepository(client, storage);

      final route = await repo.start('r1');

      expect(route.status, RouteStatus.inProgress);
    });

    test('finish debe llamar PATCH /routes/:id/finish', () async {
      final client = _MockApiClient({
        '/routes/r1/finish': {...mockSingleRouteJson, 'status': 'completed'},
      });
      final repo = RouteRepository(client, storage);

      final route = await repo.finish('r1');

      expect(route.status, RouteStatus.completed);
    });

    test('findAll debe retornar todas las rutas', () async {
      final client = _MockApiClient({
        '/routes': mockRoutesJson,
      });
      final repo = RouteRepository(client, storage);

      final routes = await repo.findAll();

      expect(routes.length, 2);
    });
  });
}