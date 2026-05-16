import '../entities/user.dart';
import '../repositories/i_auth_repository.dart';

class GetSavedUser {
  final IAuthRepository _repo;
  const GetSavedUser(this._repo);
  Future<User?> call() => _repo.getSavedUser();
}
