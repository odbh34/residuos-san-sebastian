import '../repositories/i_auth_repository.dart';

class UpdateUserZone {
  final IAuthRepository _repo;
  const UpdateUserZone(this._repo);
  Future<void> call(String userId, String zone) =>
      _repo.updateZone(userId, zone);
}
