import '../repositories/i_auth_repository.dart';

class QueryDni {
  final IAuthRepository _repo;
  const QueryDni(this._repo);
  Future<Map<String, dynamic>> call(String dni) => _repo.queryDni(dni);
}
