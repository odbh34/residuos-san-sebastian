import '../repositories/i_notification_repository.dart';

class MarkAsRead {
  final INotificationRepository repository;
  MarkAsRead(this.repository);

  Future<void> call(String notificationId) {
    return repository.markAsRead(notificationId);
  }
}
