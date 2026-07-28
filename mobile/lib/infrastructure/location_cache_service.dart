import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

class LocationCacheService {
  static const _key = 'offline_locations';
  static const _maxItems = 500;

  Future<void> cache(double lat, double lng, DateTime timestamp) async {
    final prefs = await SharedPreferences.getInstance();
    final list = _getList(prefs);
    list.add({
      'lat': lat,
      'lng': lng,
      'ts': timestamp.toIso8601String(),
    });
    while (list.length > _maxItems) {
      list.removeAt(0);
    }
    await prefs.setString(_key, jsonEncode(list));
  }

  Future<List<Map<String, dynamic>>> flush() async {
    final prefs = await SharedPreferences.getInstance();
    final list = _getList(prefs);
    await prefs.remove(_key);
    return list;
  }

  Future<bool> hasPending() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_key);
    if (raw == null || raw.isEmpty) return false;
    final list = jsonDecode(raw) as List;
    return list.isNotEmpty;
  }

  Future<int> count() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_key);
    if (raw == null || raw.isEmpty) return 0;
    return (jsonDecode(raw) as List).length;
  }

  List<Map<String, dynamic>> _getList(SharedPreferences prefs) {
    final raw = prefs.getString(_key);
    if (raw == null || raw.isEmpty) return [];
    return (jsonDecode(raw) as List)
        .cast<Map<String, dynamic>>()
        .toList();
  }
}
