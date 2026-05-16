import '../../domain/entities/route.dart';
import '../../domain/repositories/i_route_repository.dart';
import '../auth/token_storage.dart';
import '../http/api_client.dart';

class RouteRepository implements IRouteRepository {
  final ApiClient _client;
  final TokenStorage _storage;

  const RouteRepository(this._client, this._storage);

  @override
  Future<List<RouteEntity>> findAll() async {
    final data = await _client.get('/routes') as List;
    return data.map((e) => RouteEntity.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<RouteEntity> findMyRoute() async {
    final token = await _storage.getToken();
    final data = await _client.get('/routes/operator/my-route', token: token);
    return RouteEntity.fromJson(data as Map<String, dynamic>);
  }

  @override
  Future<RouteEntity> start(String id) async {
    final token = await _storage.getToken();
    final data = await _client.patch('/routes/$id/start', token: token);
    return RouteEntity.fromJson(data as Map<String, dynamic>);
  }

  @override
  Future<RouteEntity> finish(String id) async {
    final token = await _storage.getToken();
    final data = await _client.patch('/routes/$id/finish', token: token);
    return RouteEntity.fromJson(data as Map<String, dynamic>);
  }
}
