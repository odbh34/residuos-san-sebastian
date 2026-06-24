import '../../domain/entities/report.dart';
import '../../domain/repositories/i_report_repository.dart';
import '../http/api_client.dart';
import '../auth/token_storage.dart';

class ReportRepository implements IReportRepository {
  final ApiClient client;
  final TokenStorage storage;

  ReportRepository(this.client, this.storage);

  String get clientBaseUrl => baseUrl;

  @override
  Future<List<ReportEntity>> getMyReports() async {
    final token = await storage.getToken();
    final data = await client.get('/reports/my', token: token);
    final list = data as List<dynamic>;
    return list
        .map((e) => ReportEntity.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
