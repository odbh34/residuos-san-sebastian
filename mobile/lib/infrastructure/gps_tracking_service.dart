import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';
import 'package:permission_handler/permission_handler.dart';
import 'http/api_client.dart' show baseUrl;
import 'location_cache_service.dart';
import 'location_background_service.dart';
import 'auth/token_storage.dart';
import 'service_locator.dart';

class GpsTrackingService {
  static final GpsTrackingService instance = GpsTrackingService._();
  GpsTrackingService._();

  StreamSubscription<Position>? _positionSub;
  StreamSubscription<void>? _reconnectSub;
  Timer? _sendTimer;
  Position? _lastPosition;
  String? _currentRouteId;
  bool _isActive = false;

  final positionNotifier = ValueNotifier<LatLng?>(null);

  bool get isActive => _isActive;

  Future<bool> start({
    required String routeId,
    required BuildContext context,
  }) async {
    stop();

    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      if (context.mounted) _showGpsRequiredDialog(context);
      return false;
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        if (context.mounted) _showCannotProceedDialog(context);
        return false;
      }
    }

    if (permission == LocationPermission.deniedForever) {
      if (context.mounted) _showPermissionPermanentlyDeniedDialog(context);
      return false;
    }

    _currentRouteId = routeId;
    _isActive = true;

    _positionSub = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 5,
      ),
    ).listen((pos) {
      _lastPosition = pos;
      positionNotifier.value = LatLng(pos.latitude, pos.longitude);
    });

    _sendTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      _sendPosition();
    });

    _reconnectSub = ServiceLocator.wsService.onReconnect.listen((_) {
      _flushCache();
    });

    final status = await Permission.notification.request();
    if (status.isGranted || status.isLimited) {
      // notification permission OK — proceed
    }

    final token = await TokenStorage().getToken();
    if (token != null) {
      LocationBackgroundService.instance.start(
        routeId: routeId,
        token: token,
      );
    }

    return true;
  }

  void _sendPosition() {
    if (!_isActive || _currentRouteId == null || _lastPosition == null) return;
    final pos = _lastPosition!;

    if (ServiceLocator.wsService.isConnected) {
      ServiceLocator.wsService.emitLocation(
        _currentRouteId!,
        pos.latitude,
        pos.longitude,
      );
    } else {
      LocationCacheService().cache(
        pos.latitude,
        pos.longitude,
        DateTime.now(),
      );
    }
  }

  Future<void> _flushCache() async {
    final cache = LocationCacheService();
    if (!await cache.hasPending()) return;

    final items = await cache.flush();
    final token = await TokenStorage().getToken();
    try {
      final batch = items.map((e) => <String, dynamic>{
        'routeId': _currentRouteId,
        'latitude': e['lat'],
        'longitude': e['lng'],
      }).toList();
      await http.post(
        Uri.parse('$baseUrl/vehicle-locations/batch'),
        headers: {
          'Content-Type': 'application/json',
          if (token != null) 'Authorization': 'Bearer $token',
        },
        body: jsonEncode(batch),
      );
    } catch (_) {}
  }

  void stop() {
    _isActive = false;
    _reconnectSub?.cancel();
    _reconnectSub = null;
    _sendTimer?.cancel();
    _sendTimer = null;
    _positionSub?.cancel();
    _positionSub = null;
    _lastPosition = null;
    _currentRouteId = null;
    positionNotifier.value = null;
    LocationBackgroundService.instance.stop();
  }

  static Future<void> _showGpsRequiredDialog(BuildContext context) async {
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('GPS requerido'),
        content: const Text(
          'Para iniciar la ruta debes tener el GPS activado.\n\n'
          'Actívalo desde los ajustes de tu dispositivo e intenta nuevamente.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Entendido'),
          ),
        ],
      ),
    );
  }

  static Future<void> _showCannotProceedDialog(BuildContext context) async {
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Ubicación necesaria'),
        content: const Text(
          'No puedes iniciar la ruta sin activar la ubicación.\n\n'
          'Intenta nuevamente y concede el permiso cuando el sistema lo solicite.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Entendido'),
          ),
        ],
      ),
    );
  }

  static Future<void> _showPermissionPermanentlyDeniedDialog(BuildContext context) async {
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Permiso denegado permanentemente'),
        content: const Text(
          'El permiso de ubicación está denegado permanentemente.\n\n'
          'Para iniciar la ruta, ve a Ajustes > Permisos y activa la ubicación.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Entendido'),
          ),
        ],
      ),
    );
  }
}
