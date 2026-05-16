import '../entities/user.dart';
import '../repositories/i_auth_repository.dart';

class Login {
  final IAuthRepository _repo;
  const Login(this._repo);
  Future<LoginResponse> call(String email, String password) =>
      _repo.login(email, password);
}
