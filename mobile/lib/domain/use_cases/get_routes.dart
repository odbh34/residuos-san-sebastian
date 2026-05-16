import '../entities/route.dart';
import '../repositories/i_route_repository.dart';

class GetRoutes {
  final IRouteRepository _repo;
  const GetRoutes(this._repo);
  Future<List<RouteEntity>> call() => _repo.findAll();
}
