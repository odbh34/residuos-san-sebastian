import '../repositories/i_auth_repository.dart';

class Logout {
  final IAuthRepository _repo;
  const Logout(this._repo);
  Future<void> call() => _repo.logout();
}
