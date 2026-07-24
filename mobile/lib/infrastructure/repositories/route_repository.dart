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
  Future<List<RouteEntity>> findByZone(String zoneId, {String? date, String? status}) async {
    final token = await _storage.getToken();
    var query = '/routes?zoneId=$zoneId';
    if (date != null) query += '&date=$date';
    if (status != null) query += '&status=$status';
    final data = await _client.get(query, token: token) as List;
    return data.map((e) => RouteEntity.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<RouteEntity> findMyRoute() async {
    final token = await _storage.getToken();
    final data = await _client.get('/routes/operator/my-route', token: token);
    return RouteEntity.fromJson(data as Map<String, dynamic>);
  }

  @override
  Future<List<RouteEntity>> findMyRoutesToday() async {
    final token = await _storage.getToken();
    final data = await _client.get('/routes/operator/today', token: token) as List;
    return data.map((e) => RouteEntity.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<List<RouteEntity>> findMyHistory({int? limit}) async {
    final token = await _storage.getToken();
    var query = '/routes/operator/history';
    if (limit != null) query += '?limit=$limit';
    final data = await _client.get(query, token: token) as List;
    return data.map((e) => RouteEntity.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<List<RouteEntity>> findMyUpcoming() async {
    final token = await _storage.getToken();
    final data = await _client.get('/routes/operator/upcoming', token: token) as List;
    return data.map((e) => RouteEntity.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<List<RouteEntity>> findMyRoutesByDate(String date) async {
    final token = await _storage.getToken();
    final data = await _client.get('/routes/operator/today?date=$date', token: token) as List;
    return data.map((e) => RouteEntity.fromJson(e as Map<String, dynamic>)).toList();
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
