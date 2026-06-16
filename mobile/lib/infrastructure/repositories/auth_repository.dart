import '../../domain/entities/user.dart';
import '../../domain/repositories/i_auth_repository.dart';
import '../auth/token_storage.dart';
import '../http/api_client.dart';

class AuthRepository implements IAuthRepository {
  final ApiClient _client;
  final TokenStorage _storage;

  const AuthRepository(this._client, this._storage);

  @override
  Future<LoginResponse> login(String email, String password) async {
    final data = await _client.post('/auth/login', {'email': email, 'password': password});
    final response = LoginResponse.fromJson(data as Map<String, dynamic>);
    await _storage.save(
      token: response.accessToken,
      id: response.user.id,
      name: response.user.name,
      role: response.user.role.name,
    );
    return response;
  }

  @override
  Future<void> logout() => _storage.clear();

  @override
  Future<String?> getToken() => _storage.getToken();

  @override
  Future<User?> getSavedUser() async {
    final info = await _storage.getUserInfo();
    if (info['id'] == null) return null;
    return User(
      id: info['id']!,
      name: info['name'] ?? '',
      email: '',
      role: UserRole.values.firstWhere(
        (e) => e.name == info['role'],
        orElse: () => UserRole.operator,
      ),
    );
  }

  @override
  Future<LoginResponse> register({
    required String name,
    required String email,
    required String password,
    String? zone,
    String? dni,
  }) async {
    final data = await _client.post('/auth/register', {
      'name': name,
      'email': email,
      'password': password,
      if (zone != null) 'zone': zone,
      if (dni != null) 'dni': dni,
      'role': 'citizen',
    });
    final response = LoginResponse.fromJson(data as Map<String, dynamic>);
    await _storage.save(
      token: response.accessToken,
      id: response.user.id,
      name: response.user.name,
      role: response.user.role.name,
    );
    return response;
  }

  @override
  Future<Map<String, dynamic>> queryDni(String dni) async {
    final data = await _client.get('/auth/dni/$dni');
    return Map<String, dynamic>.from(data as Map);
  }
}
