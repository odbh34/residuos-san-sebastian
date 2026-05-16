import '../entities/route.dart';
import '../repositories/i_route_repository.dart';

class FinishRoute {
  final IRouteRepository _repo;
  const FinishRoute(this._repo);
  Future<RouteEntity> call(String id) => _repo.finish(id);
}
