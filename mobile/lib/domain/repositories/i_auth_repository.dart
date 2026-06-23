import '../entities/user.dart';

abstract interface class IAuthRepository {
  Future<LoginResponse> login(String email, String password);
  Future<void> logout();
  Future<String?> getToken();
  Future<User?> getSavedUser();
  Future<LoginResponse> register({
    required String name,
    required String email,
    required String password,
    String? zone,
    String? dni,
  });
  Future<Map<String, dynamic>> queryDni(String dni);
  Future<void> updateZone(String userId, String zone);
}
