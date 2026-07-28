import 'dart:async';
import 'package:flutter/services.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import '../../domain/entities/notification.dart';

class VehicleLocationUpdate {
  final String routeId;
  final double latitude;
  final double longitude;
  final DateTime createdAt;

  const VehicleLocationUpdate({
    required this.routeId,
    required this.latitude,
    required this.longitude,
    required this.createdAt,
  });
}

class RouteStatusChanged {
  final String routeId;
  final String status;

  const RouteStatusChanged({required this.routeId, required this.status});
}

class WebSocketService {
  io.Socket? _socket;
  final Set<String> _vehicleSubscriptions = {};

  final StreamController<NotificationEntity> _notificationController =
      StreamController<NotificationEntity>.broadcast();

  final StreamController<VehicleLocationUpdate> _vehicleLocationController =
      StreamController<VehicleLocationUpdate>.broadcast();

  final StreamController<RouteStatusChanged> _routeStatusController =
      StreamController<RouteStatusChanged>.broadcast();

  final StreamController<void> _reconnectController =
      StreamController<void>.broadcast();

  Stream<NotificationEntity> get notificationStream =>
      _notificationController.stream;

  Stream<VehicleLocationUpdate> get vehicleLocationStream =>
      _vehicleLocationController.stream;

  Stream<RouteStatusChanged> get routeStatusStream =>
      _routeStatusController.stream;

  Stream<void> get onReconnect => _reconnectController.stream;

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
      for (final routeId in _vehicleSubscriptions) {
        _socket!.emit('join:vehicle', routeId);
      }
      _reconnectController.add(null);
      print('[WebSocket] Conectado a /notifications');
    });

    _socket!.on('notification:new', (data) {
      if (data == null) return;
      final notification = NotificationEntity.fromJson(data as Map<String, dynamic>);
      _notificationController.add(notification);
      HapticFeedback.heavyImpact();
    });

    _socket!.on('vehicle:location-updated', (data) {
      if (data == null) return;
      final map = data as Map<String, dynamic>;
      _vehicleLocationController.add(VehicleLocationUpdate(
        routeId: map['routeId'] as String,
        latitude: (map['latitude'] as num).toDouble(),
        longitude: (map['longitude'] as num).toDouble(),
        createdAt: DateTime.parse(map['createdAt'] as String),
      ));
    });

    _socket!.on('route:status-changed', (data) {
      if (data == null) return;
      final map = data as Map<String, dynamic>;
      _routeStatusController.add(RouteStatusChanged(
        routeId: map['routeId'] as String,
        status: map['status'] as String,
      ));
    });

    _socket!.onDisconnect((_) {
      print('[WebSocket] Desconectado');
    });

    _socket!.onError((err) {
      print('[WebSocket] Error: $err');
    });

    _socket!.connect();
  }

  void emitLocation(String routeId, double latitude, double longitude) {
    _socket?.emit('vehicle:location', {
      'routeId': routeId,
      'latitude': latitude,
      'longitude': longitude,
    });
  }

  void subscribeToVehicle(String routeId) {
    _vehicleSubscriptions.add(routeId);
    _socket?.emit('join:vehicle', routeId);
  }

  void unsubscribeFromVehicle(String routeId) {
    _vehicleSubscriptions.remove(routeId);
    _socket?.emit('leave:vehicle', routeId);
  }

  void disconnect() {
    _vehicleSubscriptions.clear();
    _socket?.disconnect();
    _socket = null;
  }

  void dispose() {
    disconnect();
    _notificationController.close();
    _vehicleLocationController.close();
    _routeStatusController.close();
  }
}
