import '../entities/route.dart';

abstract interface class IRouteRepository {
  Future<List<RouteEntity>> findAll();
  Future<List<RouteEntity>> findByZone(String zoneId, {String? date, String? status});
  Future<RouteEntity> findMyRoute();
  Future<List<RouteEntity>> findMyRoutesToday();
  Future<List<RouteEntity>> findMyHistory({int? limit});
  Future<List<RouteEntity>> findMyUpcoming();
  Future<List<RouteEntity>> findMyRoutesByDate(String date);
  Future<RouteEntity> start(String id);
  Future<RouteEntity> finish(String id);
}
