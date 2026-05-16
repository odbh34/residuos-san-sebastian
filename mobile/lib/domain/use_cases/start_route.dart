import '../entities/route.dart';
import '../repositories/i_route_repository.dart';

class StartRoute {
  final IRouteRepository _repo;
  const StartRoute(this._repo);
  Future<RouteEntity> call(String id) => _repo.start(id);
}
