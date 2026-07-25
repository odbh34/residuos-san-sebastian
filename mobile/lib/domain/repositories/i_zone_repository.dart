import '../entities/zone.dart';

abstract interface class IZoneRepository {
  Future<List<Zone>> findAll();
  Future<Zone?> findById(String id);
}
