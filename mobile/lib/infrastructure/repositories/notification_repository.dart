import '../../domain/entities/notification.dart';
import '../../domain/repositories/i_notification_repository.dart';
import '../http/api_client.dart';
import '../auth/token_storage.dart';

class NotificationRepository implements INotificationRepository {
  final ApiClient client;
  final TokenStorage storage;

  NotificationRepository(this.client, this.storage);

  @override
  Future<List<NotificationEntity>> getNotifications(String userId) async {
    final token = await storage.getToken();
    final data = await client.get('/notifications?userId=$userId', token: token);
    final list = data as List<dynamic>;
    return list.map((e) => NotificationEntity.fromJson(e as Map<String, dynamic>)).toList();
  }

  @override
  Future<void> markAsRead(String notificationId) async {
    final token = await storage.getToken();
    await client.patch('/notifications/$notificationId/read', token: token);
  }

  @override
  Future<void> deleteNotification(String notificationId) async {
    final token = await storage.getToken();
    await client.delete('/notifications/$notificationId', token: token);
  }
}
