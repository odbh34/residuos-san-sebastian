import 'package:flutter/material.dart';
import '../../domain/entities/notification.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';

class NotificationListSheet extends StatefulWidget {
  final String userId;

  const NotificationListSheet({super.key, required this.userId});

  @override
  State<NotificationListSheet> createState() => _NotificationListSheetState();
}

class _NotificationListSheetState extends State<NotificationListSheet> {
  List<NotificationEntity> _notifications = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      _notifications = await ServiceLocator.getNotifications(widget.userId);
    } catch (_) {}
    if (mounted) setState(() => _loading = false);
  }

  Future<void> _markAsRead(String id) async {
    try {
      await ServiceLocator.markAsRead(id);
      setState(() {
        _notifications = _notifications.map((n) {
          if (n.id == id) return n.copyWith(isRead: true);
          return n;
        }).toList();
      });
    } catch (_) {}
  }

  Future<void> _delete(String id) async {
    try {
      await ServiceLocator.deleteNotification(id);
      setState(() => _notifications.removeWhere((n) => n.id == id));
    } catch (_) {}
  }

  String _timeAgo(DateTime date) {
    final diff = DateTime.now().difference(date);
    if (diff.inMinutes < 1) return 'Ahora';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m';
    if (diff.inHours < 24) return '${diff.inHours}h';
    return '${diff.inDays}d';
  }

  @override
  Widget build(BuildContext context) {
    return DraggableScrollableSheet(
      initialChildSize: 0.6,
      minChildSize: 0.4,
      maxChildSize: 0.85,
      expand: false,
      builder: (_, scrollController) => Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(20),
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.05),
                  blurRadius: 4,
                  offset: const Offset(0, -2),
                ),
              ],
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.notifications_outlined,
                  color: AppColors.verdePrimario,
                ),
                const SizedBox(width: 8),
                const Text(
                  'Notificaciones',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
                const Spacer(),
                Text(
                  '${_notifications.length}',
                  style: TextStyle(color: Colors.grey.shade500, fontSize: 13),
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _notifications.isEmpty
                ? Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.notifications_off_outlined,
                          size: 48,
                          color: Colors.grey.shade300,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Sin notificaciones',
                          style: TextStyle(color: Colors.grey.shade400),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    controller: scrollController,
                    padding: const EdgeInsets.only(bottom: 20),
                    itemCount: _notifications.length,
                    itemBuilder: (_, i) {
                      final n = _notifications[i];
                      return Dismissible(
                        key: Key(n.id),
                        direction: DismissDirection.endToStart,
                        background: Container(
                          color: Colors.red.shade100,
                          alignment: Alignment.centerRight,
                          padding: const EdgeInsets.only(right: 20),
                          child: const Icon(
                            Icons.delete_outline,
                            color: Colors.red,
                          ),
                        ),
                        onDismissed: (_) => _delete(n.id),
                        child: ListTile(
                          onTap: n.isRead ? null : () => _markAsRead(n.id),
                          leading: CircleAvatar(
                            backgroundColor: n.isRead
                                ? Colors.grey.shade200
                                : AppColors.verdePrimario.withOpacity(0.2),
                            radius: 20,
                            child: Icon(
                              _iconForType(n.type),
                              color: n.isRead
                                  ? Colors.grey
                                  : AppColors.verdePrimario,
                              size: 20,
                            ),
                          ),
                          title: Text(
                            n.title,
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: n.isRead
                                  ? FontWeight.normal
                                  : FontWeight.w600,
                            ),
                          ),
                          subtitle: n.body != null
                              ? Text(
                                  n.body!,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey.shade600,
                                  ),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                )
                              : null,
                          trailing: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                _timeAgo(n.createdAt),
                                style: TextStyle(
                                  fontSize: 11,
                                  color: Colors.grey.shade400,
                                ),
                              ),
                              if (!n.isRead) ...[
                                const SizedBox(height: 4),
                                Container(
                                  width: 8,
                                  height: 8,
                                  decoration: const BoxDecoration(
                                    color: AppColors.verdePrimario,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  IconData _iconForType(String? type) {
    switch (type) {
      case 'route_assigned':
        return Icons.assignment_outlined;
      case 'route_started':
        return Icons.play_arrow_outlined;
      case 'route_completed':
        return Icons.check_circle_outline;
      case 'report_status_changed':
        return Icons.report_problem_outlined;
      default:
        return Icons.notifications_outlined;
    }
  }
}
