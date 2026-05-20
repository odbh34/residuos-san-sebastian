import '../entities/notification.dart';
import '../repositories/i_notification_repository.dart';

class GetNotifications {
  final INotificationRepository repository;
  GetNotifications(this.repository);

  Future<List<NotificationEntity>> call(String userId) {
    return repository.getNotifications(userId);
  }
}
