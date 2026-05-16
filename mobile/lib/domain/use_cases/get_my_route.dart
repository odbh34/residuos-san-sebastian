import '../entities/route.dart';
import '../repositories/i_route_repository.dart';

class GetMyRoute {
  final IRouteRepository _repo;
  const GetMyRoute(this._repo);
  Future<RouteEntity> call() => _repo.findMyRoute();
}
