import '../entities/route_stop.dart';
import '../repositories/i_route_stop_repository.dart';

class GetRouteStops {
  final IRouteStopRepository _repo;
  const GetRouteStops(this._repo);
  Future<List<RouteStop>> call(String routeId) => _repo.findByRoute(routeId);
}
