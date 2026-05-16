import '../entities/route.dart';

abstract interface class IRouteRepository {
  Future<List<RouteEntity>> findAll();
  Future<RouteEntity> findMyRoute();
  Future<RouteEntity> start(String id);
  Future<RouteEntity> finish(String id);
}
