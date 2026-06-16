import '../entities/user.dart';
import '../repositories/i_auth_repository.dart';

class RegisterUser {
  final IAuthRepository _repo;
  const RegisterUser(this._repo);
  Future<LoginResponse> call({
    required String name,
    required String email,
    required String password,
    String? zone,
    String? dni,
  }) =>
      _repo.register(
        name: name,
        email: email,
        password: password,
        zone: zone,
        dni: dni,
      );
}
