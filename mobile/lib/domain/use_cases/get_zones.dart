import '../entities/zone.dart';
import '../repositories/i_zone_repository.dart';

class GetZones {
  final IZoneRepository _repo;
  const GetZones(this._repo);
  Future<List<Zone>> call() => _repo.findAll();
}
