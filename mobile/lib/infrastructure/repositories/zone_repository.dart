import '../../domain/entities/zone.dart';
import '../../domain/repositories/i_zone_repository.dart';
import '../http/api_client.dart';

class ZoneRepository implements IZoneRepository {
  final ApiClient _client;

  const ZoneRepository(this._client);

  @override
  Future<List<Zone>> findAll() async {
    final data = await _client.get('/zones') as List;
    return data.map((e) => Zone.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<Zone?> findById(String id) async {
    final data = await _client.get('/zones/$id');
    return Zone.fromJson(data as Map<String, dynamic>);
  }
}
