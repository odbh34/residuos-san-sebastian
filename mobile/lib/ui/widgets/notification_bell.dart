import 'dart:async';
import 'package:flutter/material.dart';
import '../../infrastructure/websocket/websocket_service.dart';
import '../../infrastructure/service_locator.dart';
import 'notification_list_sheet.dart';

class NotificationBell extends StatefulWidget {
  final WebSocketService wsService;
  final String userId;

  const NotificationBell({
    super.key,
    required this.wsService,
    required this.userId,
  });

  @override
  State<NotificationBell> createState() => _NotificationBellState();
}

class _NotificationBellState extends State<NotificationBell> {
  int _unreadCount = 0;
  StreamSubscription? _notifSub;

  @override
  void initState() {
    super.initState();
    _loadUnreadCount();
    _notifSub = widget.wsService.notificationStream.listen((_) {
      if (mounted) setState(() => _unreadCount++);
    });
  }

  @override
  void dispose() {
    _notifSub?.cancel();
    super.dispose();
  }

  Future<void> _loadUnreadCount() async {
    try {
      final notifications = await ServiceLocator.getNotifications(widget.userId);
      if (mounted) {
        setState(() {
          _unreadCount = notifications.where((n) => !n.isRead).length;
        });
      }
    } catch (_) {}
  }

  Future<void> _openSheet() async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => NotificationListSheet(
        userId: widget.userId,
      ),
    );
    _loadUnreadCount();
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        IconButton(
          icon: const Icon(Icons.notifications_outlined, color: Colors.white),
          onPressed: _openSheet,
        ),
        if (_unreadCount > 0)
          Positioned(
            right: 4,
            top: 2,
            child: Container(
              padding: const EdgeInsets.all(4),
              decoration: const BoxDecoration(
                color: Colors.red,
                shape: BoxShape.circle,
              ),
              constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
              child: Text(
                _unreadCount > 99 ? '99+' : '$_unreadCount',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
            ),
          ),
      ],
    );
  }
}
