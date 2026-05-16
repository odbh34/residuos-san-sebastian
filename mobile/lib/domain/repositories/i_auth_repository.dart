import '../entities/user.dart';

abstract interface class IAuthRepository {
  Future<LoginResponse> login(String email, String password);
  Future<void> logout();
  Future<String?> getToken();
  Future<User?> getSavedUser();
}
