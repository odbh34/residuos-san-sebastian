import 'dart:convert';
import 'package:http/http.dart' as http;

// Usar --dart-define-from-file=.env o definir variable en el IDE
// Emulador: http://10.0.2.2:3000 | Físico: IP de tu PC
const baseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://10.0.2.2:3000',
);

class ApiClient {
  Future<dynamic> get(String path, {String? token}) async {
    final res = await http.get(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
    );
    return _handleResponse(res);
  }

  Future<dynamic> post(String path, Map<String, dynamic> body, {String? token}) async {
    final res = await http.post(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
      body: jsonEncode(body),
    );
    return _handleResponse(res);
  }

  Future<dynamic> patch(String path, {String? token, Map<String, dynamic>? body}) async {
    final res = await http.patch(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
      body: body != null ? jsonEncode(body) : null,
    );
    return _handleResponse(res);
  }

  Future<dynamic> delete(String path, {String? token}) async {
    final res = await http.delete(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
    );
    return _handleResponse(res);
  }

  Map<String, String> _headers(String? token) => {
    'Content-Type': 'application/json',
    if (token != null) 'Authorization': 'Bearer $token',
  };

  dynamic _handleResponse(http.Response res) {
    final body = jsonDecode(res.body);
    if (res.statusCode >= 200 && res.statusCode < 300) return body;
    final message = (body is Map && body['message'] != null)
        ? body['message'].toString()
        : 'Error ${res.statusCode}';
    throw Exception(message);
  }
}
