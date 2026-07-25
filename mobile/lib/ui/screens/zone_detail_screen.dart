import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/user.dart';
import '../../domain/entities/zone.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import '../shared/status_badge.dart';
import '../widgets/app_drawer.dart';

/// Pantalla que muestra el mapa de la zona asignada al ciudadano con
/// la ruta de próxima recolección y su información.
///
/// Layout: 3/4 de pantalla para el mapa, 1/4 para la info de la ruta.
/// Si no hay rutas programadas para la zona, muestra un estado vacío.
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

  // Animación para el parpadeo de "En vivo"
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
    _load();
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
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

      // Buscar rutas de la zona
      RouteEntity? nextRoute;
      List<RouteStop> stops = [];
      try {
        final routes = await ServiceLocator.routeRepo.findByZone(zone.id);

        // Buscar ruta activa (inProgress) o la próxima pendiente
        final activeRoutes = routes.where((r) => r.status == RouteStatus.inProgress).toList();
        final pendingRoutes = routes.where((r) => r.status == RouteStatus.pending).toList()
          ..sort((a, b) => a.scheduledTime.compareTo(b.scheduledTime));

        nextRoute = activeRoutes.isNotEmpty
            ? activeRoutes.first
            : pendingRoutes.isNotEmpty
                ? pendingRoutes.first
                : null;

        // Cargar paradas si hay ruta
        if (nextRoute != null) {
          stops = await ServiceLocator.getRouteStops(nextRoute.id);
        }
      } catch (_) {
        // Si falla la carga de rutas, continúa sin ruta
      }

      if (mounted) {
        setState(() {
          _user = user;
          _zone = zone;
          _nextRoute = nextRoute;
          _stops = stops;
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
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        foregroundColor: Colors.white,
        title: const Text('Detalles de Zona'),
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
        // Mapa: 3/4 de la pantalla
        Expanded(
          flex: 3,
          child: _buildMap(zone),
        ),
        // Info zona/ruta: 1/4 de la pantalla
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
        // Polígono de la zona (solo bordes)
        if (zone.geometry != null) _buildZonePolygon(zone),
        // Polyline de la ruta
        if (_stops.length >= 2) _buildRoutePolyline(),
        // Markers de paradas
        if (_stops.isNotEmpty) _buildStopMarkers(),
      ],
    );
  }

  CameraFit? _buildCameraFit(Zone zone) {
    final points = <LatLng>[];

    // Agregar puntos del polígono de la zona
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

    // Agregar puntos de las paradas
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

    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            // Icono de ruta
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
            // Nombre de la ruta
            Expanded(
              child: Text(
                route.name,
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                overflow: TextOverflow.ellipsis,
              ),
            ),
            // Badge "EN VIVO" con punto verde parpadeando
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
            // Zona
            Icon(Icons.location_on_outlined, size: 16, color: Colors.grey.shade600),
            const SizedBox(width: 4),
            Text(
              _zone?.name ?? '',
              style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
            ),
            const SizedBox(width: 12),
            // Fecha y hora
            Icon(Icons.access_time_rounded, size: 16, color: Colors.grey.shade600),
            const SizedBox(width: 4),
            Text(
              '${route.scheduledDate} • ${route.scheduledTime}',
              style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
            ),
          ],
        ),
        const SizedBox(height: 6),
        // Estado
        StatusBadge(status: route.status, label: route.statusLabel),
      ],
    );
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
