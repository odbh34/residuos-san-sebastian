import '../entities/route_stop.dart';

abstract interface class IRouteStopRepository {
  Future<List<RouteStop>> findByRoute(String routeId);
}
