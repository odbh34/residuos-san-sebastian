import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/user.dart';
import '../../domain/entities/zone.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../domain/utils/distance_utils.dart';
import '../../infrastructure/http/api_client.dart';
import '../../infrastructure/service_locator.dart';
import '../../infrastructure/websocket/websocket_service.dart';
import '../shared/app_colors.dart';
import '../shared/status_badge.dart';
import '../widgets/app_drawer.dart';

class ZoneDetailScreen extends StatefulWidget {
  const ZoneDetailScreen({super.key});

  @override
  State<ZoneDetailScreen> createState() => _ZoneDetailScreenState();
}

class _ZoneDetailScreenState extends State<ZoneDetailScreen> with SingleTickerProviderStateMixin {
  User? _user;
  Zone? _zone;
  RouteEntity? _nextRoute;
  List<RouteStop> _stops = [];
  bool _loading = true;
  String? _error;

  LatLng? _vehiclePosition;
  List<LatLng> _vehicleHistory = [];
  int? _nextStopOrder;
  double? _nextStopDistance;
  double? _nextStopEta;
  StreamSubscription<VehicleLocationUpdate>? _vehicleSub;
  StreamSubscription<RouteStatusChanged>? _routeStatusSub;
  Timer? _routeStatusRefreshTimer;
  bool _refreshingRouteStatus = false;

  late AnimationController _pulseController;
  late Animation<double> _pulseAnimation;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat(reverse: true);
    _pulseAnimation = Tween<double>(begin: 1.0, end: 0.3).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );
    _routeStatusSub = ServiceLocator.wsService.routeStatusStream.listen((event) {
      if (!mounted) return;
      final routeId = _nextRoute?.id;
      if (routeId != null && event.routeId == routeId) {
        _load();
      }
    });
    _load();
    // Respaldo del WebSocket: mantiene la tarjeta sincronizada si el evento se
    // emitió mientras el dispositivo se estaba reconectando.
    _routeStatusRefreshTimer = Timer.periodic(
      const Duration(seconds: 3),
      (_) => _refreshRouteStatus(),
    );
  }

  @override
  void dispose() {
    _routeStatusSub?.cancel();
    _vehicleSub?.cancel();
    _routeStatusRefreshTimer?.cancel();
    ServiceLocator.wsService.unsubscribeFromVehicle(_nextRoute?.id ?? '');
    _pulseController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    _vehicleSub?.cancel();
    _vehicleSub = null;
    if (_nextRoute?.id != null) {
      ServiceLocator.wsService.unsubscribeFromVehicle(_nextRoute!.id);
    }
    _vehiclePosition = null;
    _vehicleHistory = [];
    _nextStopOrder = null;
    _nextStopDistance = null;
    _nextStopEta = null;

    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final user = await ServiceLocator.getSavedUser();
      if (user == null) {
        setState(() {
          _error = 'No se pudo cargar el usuario';
          _loading = false;
        });
        return;
      }

      final zones = await ServiceLocator.getZones();
      final zone = zones.firstWhere(
        (z) => z.name == user.zone,
        orElse: () => zones.first,
      );

      RouteEntity? nextRoute;
      List<RouteStop> stops = [];
      try {
        final routes = await ServiceLocator.routeRepo.findByZone(zone.id);

        nextRoute = _selectRoute(routes);

        if (nextRoute != null) {
          stops = await ServiceLocator.getRouteStops(nextRoute.id);
        }
      } catch (_) {}

      if (mounted) {
        setState(() {
          _user = user;
          _zone = zone;
          _nextRoute = nextRoute;
          _stops = stops;
          _loading = false;
        });
        _initVehicleTracking();
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString().replaceFirst('Exception: ', '');
          _loading = false;
        });
      }
    }
  }

  RouteEntity? _selectRoute(List<RouteEntity> routes) {
    final activeRoutes =
        routes.where((route) => route.status == RouteStatus.inProgress).toList();
    if (activeRoutes.isNotEmpty) return activeRoutes.first;

    final pendingRoutes =
        routes.where((route) => route.status == RouteStatus.pending).toList()
          ..sort((a, b) => a.scheduledTime.compareTo(b.scheduledTime));
    return pendingRoutes.isNotEmpty ? pendingRoutes.first : null;
  }

  Future<void> _refreshRouteStatus() async {
    final zone = _zone;
    if (zone == null || _loading || _refreshingRouteStatus) return;

    _refreshingRouteStatus = true;
    try {
      final routes = await ServiceLocator.routeRepo.findByZone(zone.id);
      if (!mounted) return;
      final refreshedRoute = _selectRoute(routes);
      final currentRoute = _nextRoute;

      if (currentRoute?.id != refreshedRoute?.id ||
          currentRoute?.status != refreshedRoute?.status) {
        await _load();
      }
    } catch (_) {
      // El WebSocket sigue siendo el canal principal; se reintentará luego.
    } finally {
      _refreshingRouteStatus = false;
    }
  }

  void _initVehicleTracking() {
    final route = _nextRoute;
    if (route == null) return;

    ServiceLocator.wsService.subscribeToVehicle(route.id);

    _fetchInitialVehicleData(route.id);

    _vehicleSub = ServiceLocator.wsService.vehicleLocationStream.listen((update) {
      if (update.routeId != route.id || !mounted) return;
      setState(() {
        _vehiclePosition = LatLng(update.latitude, update.longitude);
        _vehicleHistory.add(LatLng(update.latitude, update.longitude));
      });
      _calculateNextStop();
    });
  }

  Future<void> _fetchInitialVehicleData(String routeId) async {
    try {
      final client = ApiClient();
      final latest = await client.get('/vehicle-locations/$routeId/latest');
      final history = await client.get('/vehicle-locations/$routeId');
      if (latest is Map<String, dynamic> && latest['latitude'] != null && mounted) {
        setState(() {
          _vehiclePosition = LatLng(
            (latest['latitude'] as num).toDouble(),
            (latest['longitude'] as num).toDouble(),
          );
        });
      }
      if (history is List && mounted) {
        setState(() {
          _vehicleHistory = history.map((e) => LatLng(
            (e['latitude'] as num).toDouble(),
            (e['longitude'] as num).toDouble(),
          )).toList();
        });
      }
      _calculateNextStop();
    } catch (_) {}
  }

  void _calculateNextStop() {
    if (_vehiclePosition == null || _stops.length < 2) return;
    final pos = _vehiclePosition!;
    final points = _stops.map((s) => LatLng(s.latitude, s.longitude)).toList();

    int segIdx = 0;
    double minDist = double.infinity;
    for (int i = 0; i < points.length - 1; i++) {
      final d = _distToSegment(pos, points[i], points[i + 1]);
      if (d < minDist) {
        minDist = d;
        segIdx = i;
      }
    }

    final nextStop = _stops[segIdx + 1];
    final dist = haversine(
      pos.latitude, pos.longitude,
      nextStop.latitude, nextStop.longitude,
    );
    if (mounted) {
      setState(() {
        _nextStopOrder = nextStop.order;
        _nextStopDistance = dist;
        _nextStopEta = (dist / 40.0) * 60.0;
      });
    }
  }

  double _distToSegment(LatLng p, LatLng a, LatLng b) {
    final abx = b.longitude - a.longitude;
    final aby = b.latitude - a.latitude;
    final apx = p.longitude - a.longitude;
    final apy = p.latitude - a.latitude;
    double t = (apx * abx + apy * aby) / (abx * abx + aby * aby);
    t = t.clamp(0.0, 1.0);
    final cx = a.longitude + t * abx;
    final cy = a.latitude + t * aby;
    return haversine(p.latitude, p.longitude, cy, cx);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.fondoPantalla,
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        foregroundColor: Colors.white,
        title: const Text('Seguimiento en Tiempo Real'),
      ),
      drawer: _user != null ? AppDrawer(user: _user, currentRoute: '/zone-detail') : null,
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.verdePrimario))
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(_error!, style: const TextStyle(color: Colors.red)),
                      const SizedBox(height: 12),
                      ElevatedButton(onPressed: _load, child: const Text('Reintentar')),
                    ],
                  ),
                )
              : _buildContent(),
    );
  }

  Widget _buildContent() {
    final zone = _zone;
    if (zone == null) {
      return const Center(child: Text('No se encontró tu zona asignada'));
    }

    return Column(
      children: [
        Expanded(
          flex: 3,
          child: _buildMap(zone),
        ),
        Expanded(
          flex: 1,
          child: _buildInfoSection(),
        ),
      ],
    );
  }

  Widget _buildMap(Zone zone) {
    return FlutterMap(
      options: MapOptions(
        initialCenter: const LatLng(-13.5350, -71.9147),
        initialZoom: 13,
        initialCameraFit: _buildCameraFit(zone),
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.residuos.mobile',
        ),
        if (zone.geometry != null) _buildZonePolygon(zone),
        if (_stops.length >= 2) _buildRoutePolyline(),
        if (_stops.isNotEmpty) _buildStopMarkers(),
        if (_vehiclePosition != null)
          MarkerLayer(
            markers: [
              Marker(
                point: _vehiclePosition!,
                width: 80,
                height: 80,
                alignment: Alignment.center,
                child: _VehicleDot(),
              ),
            ],
          ),
      ],
    );
  }

  CameraFit? _buildCameraFit(Zone zone) {
    final points = <LatLng>[];

    if (zone.geometry != null) {
      final coords = zone.geometry!['coordinates'] as List?;
      if (coords != null && coords.isNotEmpty) {
        final ring = coords[0] as List;
        for (final pt in ring) {
          final p = pt as List;
          points.add(LatLng((p[1] as num).toDouble(), (p[0] as num).toDouble()));
        }
      }
    }

    for (final stop in _stops) {
      points.add(LatLng(stop.latitude, stop.longitude));
    }

    if (points.isEmpty) return null;
    return CameraFit.bounds(
      bounds: LatLngBounds.fromPoints(points),
      padding: const EdgeInsets.all(36),
    );
  }

  PolygonLayer _buildZonePolygon(Zone zone) {
    final coords = zone.geometry!['coordinates'] as List;
    final ring = coords[0] as List;
    final points = ring.map<LatLng>((pt) {
      final p = pt as List;
      return LatLng((p[1] as num).toDouble(), (p[0] as num).toDouble());
    }).toList();

    return PolygonLayer(
      polygons: [
        Polygon(
          points: points,
          color: Colors.transparent,
          borderColor: AppColors.verdePrimario,
          borderStrokeWidth: 2.5,
        ),
      ],
    );
  }

  PolylineLayer _buildRoutePolyline() {
    final points = _stops.map((s) => LatLng(s.latitude, s.longitude)).toList();
    return PolylineLayer(
      polylines: [
        Polyline(
          points: points,
          strokeWidth: 4,
          color: AppColors.verdePrimario,
        ),
      ],
    );
  }

  MarkerLayer _buildStopMarkers() {
    return MarkerLayer(
      markers: _stops.map((stop) => Marker(
        point: LatLng(stop.latitude, stop.longitude),
        width: 30,
        height: 30,
        child: Container(
          decoration: BoxDecoration(
            color: AppColors.verdePrimario,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 2),
            boxShadow: const [
              BoxShadow(color: Colors.black26, blurRadius: 4, offset: Offset(0, 2)),
            ],
          ),
          alignment: Alignment.center,
          child: Text(
            '${stop.order}',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 11,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      )).toList(),
    );
  }

  Widget _buildInfoSection() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.1),
            blurRadius: 6,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: _nextRoute != null ? _buildRouteInfo() : _buildEmptyState(),
    );
  }

  Widget _buildRouteInfo() {
    final route = _nextRoute!;
    final isActive = route.status == RouteStatus.inProgress;

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: (isActive ? Colors.orange : AppColors.azulPendiente).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(
                  isActive ? Icons.route_rounded : Icons.schedule_rounded,
                  color: isActive ? Colors.orange : AppColors.azulPendiente,
                  size: 18,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  route.name,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              if (isActive)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    AnimatedBuilder(
                      animation: _pulseAnimation,
                      builder: (context, child) {
                        return Container(
                          width: 8,
                          height: 8,
                          decoration: const BoxDecoration(
                            color: Color(0xFF00C853),
                            shape: BoxShape.circle,
                          ),
                          child: Opacity(
                            opacity: _pulseAnimation.value,
                            child: Container(
                              width: 8,
                              height: 8,
                              decoration: const BoxDecoration(
                                color: Color(0xFF00C853),
                                shape: BoxShape.circle,
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                    const SizedBox(width: 6),
                    const Text(
                      'EN VIVO',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: Colors.black87,
                      ),
                    ),
                  ],
                ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Icon(Icons.location_on_outlined, size: 16, color: Colors.grey.shade600),
              const SizedBox(width: 4),
              Text(
                _zone?.name ?? '',
                style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
              ),
              const SizedBox(width: 12),
              Icon(Icons.access_time_rounded, size: 16, color: Colors.grey.shade600),
              const SizedBox(width: 4),
              Text(
                '${route.scheduledDate} • ${route.scheduledTime}',
                style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              StatusBadge(status: route.status, label: route.statusLabel),
              if (_vehiclePosition != null) ...[
                const Spacer(),
                Text(
                  '${_vehiclePosition!.latitude.toStringAsFixed(4)}, ${_vehiclePosition!.longitude.toStringAsFixed(4)}',
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
                ),
              ],
            ],
          ),
          if (isActive && _nextStopOrder != null) ...[
            const SizedBox(height: 8),
            const Divider(height: 1),
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(Icons.flag_rounded, size: 14, color: AppColors.verdePrimario),
                const SizedBox(width: 4),
                Text('Parada #$_nextStopOrder', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                const Spacer(),
                Icon(Icons.straighten_rounded, size: 14, color: Colors.grey),
                const SizedBox(width: 4),
                Text('${_nextStopDistance!.toStringAsFixed(2)} km', style: const TextStyle(fontSize: 13)),
                const SizedBox(width: 16),
                Icon(Icons.timer_rounded, size: 14, color: Colors.grey),
                const SizedBox(width: 4),
                Text(_formatEta(_nextStopEta!), style: const TextStyle(fontSize: 13)),
              ],
            ),
          ],
        ],
      ),
    );
  }

  String _formatEta(double minutes) {
    final sec = (minutes * 60).round();
    return sec >= 60 ? '${sec ~/ 60}m ${sec % 60}s' : '${sec}s';
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.route_outlined, color: Colors.grey.shade400, size: 36),
          const SizedBox(height: 8),
          Text(
            'No hay rutas programadas para esta zona',
            style: TextStyle(color: Colors.grey.shade500, fontSize: 13),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }
}

class _VehicleDot extends StatefulWidget {
  @override
  State<_VehicleDot> createState() => _VehicleDotState();
}

class _VehicleDotState extends State<_VehicleDot> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _scaleAnim;
  late Animation<double> _opacityAnim;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);
    _scaleAnim = Tween<double>(begin: 1.0, end: 2.0).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
    _opacityAnim = Tween<double>(begin: 0.4, end: 0.0).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (_, _) => Stack(
        alignment: Alignment.center,
        children: [
          Container(
            width: 24 * _scaleAnim.value,
            height: 24 * _scaleAnim.value,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: const Color(0xFF2D6A2D).withValues(alpha: _opacityAnim.value),
            ),
          ),
          Container(
            width: 24,
            height: 24,
            decoration: BoxDecoration(
              color: Colors.white,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.grey.shade400, width: 3),
              boxShadow: const [
                BoxShadow(color: Colors.black26, blurRadius: 6, offset: Offset(0, 3)),
              ],
            ),
            alignment: Alignment.center,
            child: Container(
              width: 10,
              height: 10,
              decoration: const BoxDecoration(
                color: Color(0xFF2D6A2D),
                shape: BoxShape.circle,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
