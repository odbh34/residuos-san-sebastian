import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;

// Usar --dart-define-from-file=.env o definir variable en el IDE
// Emulador: http://10.0.2.2:3000 | Físico: IP de tu PC
const baseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'https://residuos-backend-8t21.onrender.com',
);

class ApiClient {
  Future<dynamic> get(String path, {String? token}) async {
    final res = await http.get(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
    );
    return _handleResponse(res);
  }

  Future<dynamic> post(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    final res = await http.post(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
      body: jsonEncode(body),
    );
    return _handleResponse(res);
  }

  Future<dynamic> put(
    String path,
    Map<String, dynamic> body, {
    String? token,
  }) async {
    final res = await http.put(
      Uri.parse('$baseUrl$path'),
      headers: _headers(token),
      body: jsonEncode(body),
    );
    return _handleResponse(res);
  }

  Future<dynamic> patch(
    String path, {
    String? token,
    Map<String, dynamic>? body,
  }) async {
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

  Map<String, String> _authHeaders(String? token) => {
    if (token != null) 'Authorization': 'Bearer $token',
  };

  Future<dynamic> multipartPost(
    String path,
    Map<String, String> fields,
    String fileField,
    File file, {
    String? token,
  }) async {
    final request = http.MultipartRequest('POST', Uri.parse('$baseUrl$path'));
    request.headers.addAll(_authHeaders(token));
    request.fields.addAll(fields);
    request.files.add(await http.MultipartFile.fromPath(fileField, file.path));
    final streamed = await request.send();
    final res = await http.Response.fromStream(streamed);
    return _handleResponse(res);
  }

  dynamic _handleResponse(http.Response res) {
    final body = jsonDecode(res.body);
    if (res.statusCode >= 200 && res.statusCode < 300) return body;
    final message = (body is Map && body['message'] != null)
        ? body['message'].toString()
        : 'Error ${res.statusCode}';
    throw Exception(message);
  }
}
