import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/user.dart';
import '../../domain/entities/zone.dart';
import '../../domain/entities/route.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import '../shared/status_badge.dart';
import '../widgets/app_drawer.dart';

class MyZoneScreen extends StatefulWidget {
  const MyZoneScreen({super.key});

  @override
  State<MyZoneScreen> createState() => _MyZoneScreenState();
}

class _MyZoneScreenState extends State<MyZoneScreen> {
  User? _user;
  Zone? _zone;
  RouteEntity? _todayRoute;
  bool _loading = true;
  String? _error;
  bool _initialLoadDone = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_initialLoadDone) {
      _initialLoadDone = true;
      _load();
    }
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final args = ModalRoute.of(context)?.settings.arguments;
      String? zoneId;
      if (args is String) {
        zoneId = args;
      } else {
        final user = await ServiceLocator.getSavedUser();
        _user = user;
        if (user?.zone != null) {
          final zones = await ServiceLocator.getZones();
          final zoneNum = int.tryParse(
            user!.zone!.replaceAll(RegExp(r'[^0-9]'), ''),
          );
          if (zoneNum != null) {
            zoneId = zones.where((z) => z.number == zoneNum).firstOrNull?.id;
          }
        }
      }

      if (zoneId == null) {
        if (mounted) {
          setState(() {
            _error = 'No se pudo determinar la zona';
            _loading = false;
          });
        }
        return;
      }

      final zones = await ServiceLocator.getZones();
      final zone = zones.where((z) => z.id == zoneId).firstOrNull;
      if (zone == null) {
        if (mounted) {
          setState(() {
            _error = 'Zona no encontrada';
            _loading = false;
          });
        }
        return;
      }

      RouteEntity? todayRoute;
      try {
        final now = DateTime.now();
        final dateStr =
            '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
        final routes = await ServiceLocator.routeRepo.findByZone(zone.id, date: dateStr);
        if (routes.isNotEmpty) {
          final active = routes.where((r) => r.status == RouteStatus.inProgress).firstOrNull;
          final pending = routes.where((r) => r.status == RouteStatus.pending).toList()
            ..sort((a, b) => a.scheduledTime.compareTo(b.scheduledTime));
          todayRoute = active ?? (pending.isNotEmpty ? pending.first : routes.first);
        }
      } catch (_) {}

      if (mounted) {
        setState(() {
          _zone = zone;
          _todayRoute = todayRoute;
          _loading = false;
        });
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.fondoPantalla,
      drawer: _user != null ? AppDrawer(user: _user, currentRoute: '/my-zone') : null,
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        foregroundColor: Colors.white,
        title: const Text('Mi Zona'),
      ),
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
      return const Center(child: Text('No se encontró la zona'));
    }

    return RefreshIndicator(
      onRefresh: _load,
      color: AppColors.verdePrimario,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _buildZoneHeader(zone),
          const SizedBox(height: 16),
          if (_todayRoute != null) _buildRouteStatus(_todayRoute!),
          if (_todayRoute != null) const SizedBox(height: 16),
          _buildMapCard(zone),
          const SizedBox(height: 16),
          _buildNeighborhoodsCard(zone),
          const SizedBox(height: 16),
          _buildScheduleCard(zone),
          const SizedBox(height: 24),
        ],
      ),
    );
  }

  Widget _buildZoneHeader(Zone zone) {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Row(
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: AppColors.verdePrimario.withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              alignment: Alignment.center,
              child: Text(
                '${zone.number}',
                style: const TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: AppColors.verdePrimario,
                ),
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Zona ${zone.number}',
                    style: const TextStyle(fontSize: 14, color: Colors.grey),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    zone.name,
                    style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRouteStatus(RouteEntity route) {
    final isActive = route.status == RouteStatus.inProgress;
    final isCompleted = route.status == RouteStatus.completed;

    IconData icon;
    Color color;
    String label;

    if (isActive) {
      icon = Icons.engineering;
      color = Colors.orange;
      label = 'Recolección en progreso';
    } else if (isCompleted) {
      icon = Icons.check_circle_outline;
      color = AppColors.verdePrimario;
      label = 'Atendida hoy';
    } else {
      icon = Icons.schedule_rounded;
      color = AppColors.azulPendiente;
      label = 'Pendiente — ${route.scheduledTime}';
    }

    return Card(
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      color: color.withOpacity(0.08),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            Icon(icon, color: color, size: 22),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: color),
              ),
            ),
            StatusBadge(status: route.status, label: route.statusLabel),
          ],
        ),
      ),
    );
  }

  Widget _buildMapCard(Zone zone) {
    final geo = zone.geometry;
    if (geo == null) return const SizedBox.shrink();

    final coords = geo['coordinates'] as List?;
    LatLngBounds? bounds;
    List<LatLng> polygonPoints = [];

    if (coords != null && coords.isNotEmpty) {
      final ring = coords[0] as List;
      polygonPoints = ring.map<LatLng>((pt) {
        final p = pt as List;
        return LatLng((p[1] as num).toDouble(), (p[0] as num).toDouble());
      }).toList();

      double? n, s, e, w;
      for (final p in polygonPoints) {
        n = n == null ? p.latitude : (n > p.latitude ? n : p.latitude);
        s = s == null ? p.latitude : (s < p.latitude ? s : p.latitude);
        e = e == null ? p.longitude : (e > p.longitude ? e : p.longitude);
        w = w == null ? p.longitude : (w < p.longitude ? w : p.longitude);
      }
      if (n != null) bounds = LatLngBounds(LatLng(s!, w!), LatLng(n, e!));
    }

    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: double.infinity,
            height: 200,
            child: FlutterMap(
              options: MapOptions(
                initialCenter: const LatLng(-13.5350, -71.9147),
                initialZoom: 13,
                initialCameraFit: bounds != null
                    ? CameraFit.bounds(bounds: bounds, padding: const EdgeInsets.all(24))
                    : null,
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.residuos.mobile',
                ),
                PolygonLayer(
                  polygons: [
                    Polygon(
                      points: polygonPoints,
                      color: AppColors.verdePrimario.withOpacity(0.15),
                      borderColor: AppColors.verdePrimario,
                      borderStrokeWidth: 2.5,
                    ),
                  ],
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Icon(Icons.info_outline, size: 14, color: Colors.grey.shade600),
                const SizedBox(width: 6),
                Text(
                  'El polígono muestra los límites de tu zona',
                  style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildNeighborhoodsCard(Zone zone) {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.location_city_outlined, size: 20, color: AppColors.verdePrimario),
                const SizedBox(width: 8),
                const Text(
                  'Barrios y APVs',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 12),
            ...zone.neighborhoods.map(
              (n) => Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('  \u2022  ', style: TextStyle(color: AppColors.verdePrimario)),
                    Expanded(child: Text(n, style: const TextStyle(fontSize: 14))),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildScheduleCard(Zone zone) {
    String shiftLabel;
    switch (zone.shift) {
      case Shift.morning:
        shiftLabel = 'Ma\u00F1ana';
        break;
      case Shift.afternoon:
        shiftLabel = 'Tarde';
        break;
      case Shift.night:
        shiftLabel = 'Noche';
        break;
    }

    final days = zone.collectionDays
        .split(',')
        .map((d) => d.trim())
        .where((d) => d.isNotEmpty)
        .toList();

    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.calendar_month_outlined, size: 20, color: AppColors.verdePrimario),
                const SizedBox(width: 8),
                const Text(
                  'Horario de Recolecci\u00F3n',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
              decoration: BoxDecoration(
                color: AppColors.verdePrimario.withOpacity(0.08),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Row(
                children: [
                  Expanded(child: Text('D\u00EDa', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13))),
                  Expanded(child: Text('Turno', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13))),
                  Expanded(child: Text('Horario', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13))),
                ],
              ),
            ),
            const SizedBox(height: 4),
            ...days.map(
              (day) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 12),
                child: Row(
                  children: [
                    Expanded(child: Text(day, style: const TextStyle(fontSize: 14))),
                    Expanded(child: Text(shiftLabel, style: const TextStyle(fontSize: 14))),
                    Expanded(child: Text(zone.collectionTime, style: const TextStyle(fontSize: 14))),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
