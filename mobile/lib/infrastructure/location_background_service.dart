import 'dart:async';
import 'dart:convert';
import 'package:flutter/services.dart';
import 'package:flutter_background_service/flutter_background_service.dart';
import 'package:geolocator/geolocator.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;
import 'package:shared_preferences/shared_preferences.dart';
import 'http/api_client.dart' show baseUrl;

const _cacheKey = 'offline_locations';
const _maxCacheItems = 500;

@pragma('vm:entry-point')
void _onStart(ServiceInstance service) {
  StreamSubscription<Position>? positionSub;
  Timer? sendTimer;
  io.Socket? socket;
  Position? lastPosition;

  final android = service as AndroidServiceInstance?;

  service.on('start').listen((data) async {
    if (data == null) return;
    final routeId = data['routeId'] as String;
    final token = data['token'] as String;
    final wsUrl = data['wsUrl'] as String;

    android?.setAsForegroundService();

    positionSub = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 5,
      ),
    ).listen((pos) {
      lastPosition = pos;
      android?.setForegroundNotificationInfo(
        title: 'Residuos San Sebastián',
        content:
            'GPS activo — ${pos.latitude.toStringAsFixed(4)}, ${pos.longitude.toStringAsFixed(4)}',
      );
    });

    socket = io.io(
      '$wsUrl/notifications',
      io.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': token})
          .enableForceNew()
          .build(),
    );
    socket!.connect();

    sendTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      _sendPosition(routeId, lastPosition, socket);
    });
  });

  service.on('stopService').listen((_) {
    sendTimer?.cancel();
    positionSub?.cancel();
    socket?.disconnect();
    service.stopSelf();
  });
}

void _sendPosition(
  String routeId,
  Position? lastPosition,
  io.Socket? socket,
) {
  if (lastPosition == null) return;

  if (socket != null && socket.connected) {
    socket.emit('vehicle:location', {
      'routeId': routeId,
      'latitude': lastPosition.latitude,
      'longitude': lastPosition.longitude,
    });
  } else {
    _cacheOffline(lastPosition.latitude, lastPosition.longitude);
  }
}

Future<void> _cacheOffline(double lat, double lng) async {
  final prefs = await SharedPreferences.getInstance();
  final raw = prefs.getString(_cacheKey);
  final list = (raw != null && raw.isNotEmpty)
      ? (jsonDecode(raw) as List).cast<Map<String, dynamic>>().toList()
      : <Map<String, dynamic>>[];
  list.add({
    'lat': lat,
    'lng': lng,
    'ts': DateTime.now().toIso8601String(),
  });
  while (list.length > _maxCacheItems) {
    list.removeAt(0);
  }
  await prefs.setString(_cacheKey, jsonEncode(list));
}

class LocationBackgroundService {
  static const _channelId = 'location_tracking';
  static const _notificationId = 888;

  static final LocationBackgroundService instance =
      LocationBackgroundService._();
  LocationBackgroundService._();

  bool _isRunning = false;

  bool get isRunning => _isRunning;

  Future<void> start({
    required String routeId,
    required String token,
  }) async {
    if (_isRunning) return;
    _isRunning = true;

    await _createNotificationChannel();

    final service = FlutterBackgroundService();
    await service.configure(
      iosConfiguration: IosConfiguration(
        autoStart: true,
        onForeground: (svc) {},
        onBackground: (svc) => true,
      ),
      androidConfiguration: AndroidConfiguration(
        onStart: _onStart,
        autoStart: true,
        isForegroundMode: true,
        foregroundServiceTypes: [AndroidForegroundType.location],
        notificationChannelId: _channelId,
        initialNotificationTitle: 'Residuos San Sebastián',
        initialNotificationContent: 'Transmitiendo ubicación',
        foregroundServiceNotificationId: _notificationId,
      ),
    );

    service.startService();
    service.invoke('start', {
      'routeId': routeId,
      'token': token,
      'wsUrl': baseUrl,
    });
  }

  Future<void> _createNotificationChannel() async {
    try {
      const channel = MethodChannel(
        'pe.gob.sansebastian.mobile/notifications',
      );
      await channel.invokeMethod('createNotificationChannel', {
        'channelId': _channelId,
        'channelName': 'Ubicación en ruta',
        'channelDescription':
            'Notificaciones durante el servicio de recolección',
      });
    } catch (_) {}
  }

  Future<void> stop() async {
    if (!_isRunning) return;
    final service = FlutterBackgroundService();
    service.invoke('stopService');
    _isRunning = false;
  }
}
