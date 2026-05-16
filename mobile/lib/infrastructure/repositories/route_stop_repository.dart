import '../../domain/entities/route_stop.dart';
import '../../domain/repositories/i_route_stop_repository.dart';
import '../http/api_client.dart';

class RouteStopRepository implements IRouteStopRepository {
  final ApiClient _client;

  const RouteStopRepository(this._client);

  @override
  Future<List<RouteStop>> findByRoute(String routeId) async {
    final data = await _client.get('/routes/$routeId/stops') as List;
    return data.map((e) => RouteStop.fromJson(e as Map<String, dynamic>)).toList();
  }
}
