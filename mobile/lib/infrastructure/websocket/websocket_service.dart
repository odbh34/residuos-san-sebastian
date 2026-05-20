import 'dart:async';
import 'package:flutter/services.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../../domain/entities/notification.dart';

class WebSocketService {
  io.Socket? _socket;

  final StreamController<NotificationEntity> _notificationController =
      StreamController<NotificationEntity>.broadcast();

  Stream<NotificationEntity> get notificationStream =>
      _notificationController.stream;

  bool get isConnected => _socket?.connected ?? false;

  void connect(String baseUrl, String token) {
    disconnect();

    _socket = io.io(
      '$baseUrl/notifications',
      io.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': token})
          .enableForceNew()
          .build(),
    );

    _socket!.onConnect((_) {
      print('[WebSocket] Conectado a /notifications');
    });

    _socket!.on('notification:new', (data) {
      if (data == null) return;
      final notification = NotificationEntity.fromJson(data as Map<String, dynamic>);
      _notificationController.add(notification);
      HapticFeedback.heavyImpact();
    });

    _socket!.onDisconnect((_) {
      print('[WebSocket] Desconectado');
    });

    _socket!.onError((err) {
      print('[WebSocket] Error: $err');
    });

    _socket!.connect();
  }

  void disconnect() {
    _socket?.disconnect();
    _socket = null;
  }

  void dispose() {
    disconnect();
    _notificationController.close();
  }
}
