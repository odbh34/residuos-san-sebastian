import 'package:shared_preferences/shared_preferences.dart';

class TokenStorage {
  static const _keyToken = 'token';
  static const _keyName = 'user_name';
  static const _keyRole = 'user_role';
  static const _keyId = 'user_id';
  static const _keyEmail = 'user_email';
  static const _keyZone = 'user_zone';

  Future<void> save({
    required String token,
    required String id,
    required String name,
    required String role,
    String? email,
    String? zone,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyToken, token);
    await prefs.setString(_keyId, id);
    await prefs.setString(_keyName, name);
    await prefs.setString(_keyRole, role);
    if (email != null) await prefs.setString(_keyEmail, email);
    if (zone != null) await prefs.setString(_keyZone, zone);
  }

  Future<void> saveZone(String zone) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_keyZone, zone);
  }

  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_keyToken);
    await prefs.remove(_keyId);
    await prefs.remove(_keyName);
    await prefs.remove(_keyRole);
    await prefs.remove(_keyEmail);
    await prefs.remove(_keyZone);
  }

  Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyToken);
  }

  Future<Map<String, String?>> getUserInfo() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      'id': prefs.getString(_keyId),
      'name': prefs.getString(_keyName),
      'role': prefs.getString(_keyRole),
      'email': prefs.getString(_keyEmail),
      'zone': prefs.getString(_keyZone),
    };
  }
}
