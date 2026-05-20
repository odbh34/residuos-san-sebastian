import '../repositories/i_notification_repository.dart';

class DeleteNotification {
  final INotificationRepository repository;
  DeleteNotification(this.repository);

  Future<void> call(String notificationId) {
    return repository.deleteNotification(notificationId);
  }
}
