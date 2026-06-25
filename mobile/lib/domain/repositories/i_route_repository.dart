import '../entities/route.dart';

abstract interface class IRouteRepository {
  Future<List<RouteEntity>> findAll();
  Future<List<RouteEntity>> findByZone(String zoneId, {String? date, String? status});
  Future<RouteEntity> findMyRoute();
  Future<RouteEntity> start(String id);
  Future<RouteEntity> finish(String id);
}
