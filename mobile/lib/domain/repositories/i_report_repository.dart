import '../entities/report.dart';

abstract class IReportRepository {
  Future<List<ReportEntity>> getMyReports();
}
