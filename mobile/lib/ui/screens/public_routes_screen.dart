import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/service_locator.dart';

const _center = LatLng(-13.5350, -71.9147);

const _routeColors = [
  Color(0xFFef4444), Color(0xFF3b82f6), Color(0xFF22c55e), Color(0xFFf59e0b),
  Color(0xFF8b5cf6), Color(0xFFec4899), Color(0xFF14b8a6), Color(0xFFf97316),
];

class PublicRoutesScreen extends StatefulWidget {
  const PublicRoutesScreen({super.key});

  @override
  State<PublicRoutesScreen> createState() => _PublicRoutesScreenState();
}

class _PublicRoutesScreenState extends State<PublicRoutesScreen> {
  List<RouteEntity> _routes = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final routes = await ServiceLocator.getRoutes();
      if (mounted) setState(() => _routes = routes);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Color _statusColor(RouteStatus status) {
    switch (status) {
      case RouteStatus.inProgress: return Colors.blue.shade700;
      case RouteStatus.completed: return Colors.green.shade700;
      case RouteStatus.pending: return Colors.orange.shade700;
    }
  }

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        backgroundColor: Colors.grey.shade50,
        appBar: AppBar(
          backgroundColor: const Color(0xFF2D6A2D),
          foregroundColor: Colors.white,
          title: const Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Rutas de recolección', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              Text('Municipalidad de San Sebastián', style: TextStyle(fontSize: 11, color: Color(0xFFB8E0B8))),
            ],
          ),
          actions: [
            IconButton(onPressed: _load, icon: const Icon(Icons.refresh)),
          ],
          bottom: const TabBar(
            indicatorColor: Colors.white,
            labelColor: Colors.white,
            unselectedLabelColor: Color(0xFFB8E0B8),
            tabs: [
              Tab(icon: Icon(Icons.list), text: 'Lista'),
              Tab(icon: Icon(Icons.map_outlined), text: 'Mapa'),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            _ListTab(
              routes: _routes,
              loading: _loading,
              error: _error,
              onRetry: _load,
              statusColor: _statusColor,
            ),
            _MapTab(routes: _routes, loading: _loading),
          ],
        ),
        floatingActionButton: FloatingActionButton.extended(
          onPressed: () => Navigator.pushNamed(context, '/login'),
          backgroundColor: const Color(0xFF2D6A2D),
          foregroundColor: Colors.white,
          icon: const Icon(Icons.person),
          label: const Text('Soy operador'),
        ),
      ),
    );
  }
}

// ── Lista ──────────────────────────────────────────────────────────────────

class _ListTab extends StatelessWidget {
  final List<RouteEntity> routes;
  final bool loading;
  final String? error;
  final VoidCallback onRetry;
  final Color Function(RouteStatus) statusColor;

  const _ListTab({
    required this.routes,
    required this.loading,
    required this.error,
    required this.onRetry,
    required this.statusColor,
  });

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF2D6A2D)));
    }
    if (error != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.wifi_off, size: 48, color: Colors.grey),
            const SizedBox(height: 12),
            Text('No se pudo cargar', style: TextStyle(color: Colors.grey.shade600)),
            const SizedBox(height: 8),
            ElevatedButton(onPressed: onRetry, child: const Text('Reintentar')),
          ],
        ),
      );
    }
    if (routes.isEmpty) {
      return const Center(child: Text('No hay rutas registradas', style: TextStyle(color: Colors.grey)));
    }
    return RefreshIndicator(
      onRefresh: () async => onRetry(),
      color: const Color(0xFF2D6A2D),
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: routes.length,
        itemBuilder: (_, i) => _RouteCard(route: routes[i], statusColor: statusColor(routes[i].status)),
      ),
    );
  }
}

class _RouteCard extends StatelessWidget {
  final RouteEntity route;
  final Color statusColor;
  const _RouteCard({required this.route, required this.statusColor});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      elevation: 1,
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(route.name,
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: statusColor.withOpacity(0.12),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(route.statusLabel,
                      style: TextStyle(fontSize: 11, color: statusColor, fontWeight: FontWeight.w600)),
                ),
              ],
            ),
            if (route.description != null) ...[
              const SizedBox(height: 4),
              Text(route.description!, style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
            ],
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.calendar_today, size: 13, color: Colors.grey),
                const SizedBox(width: 4),
                Text(route.scheduledDate, style: const TextStyle(fontSize: 12)),
                const SizedBox(width: 12),
                const Icon(Icons.access_time, size: 13, color: Colors.grey),
                const SizedBox(width: 4),
                Text(route.scheduledTime, style: const TextStyle(fontSize: 12)),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ── Mapa ───────────────────────────────────────────────────────────────────

class _MapTab extends StatefulWidget {
  final List<RouteEntity> routes;
  final bool loading;
  const _MapTab({required this.routes, required this.loading});

  @override
  State<_MapTab> createState() => _MapTabState();
}

class _MapTabState extends State<_MapTab> {
  final Map<String, List<RouteStop>> _stops = {};
  final MapController _mapController = MapController();
  bool _loadingStops = false;
  String? _selectedRouteId;

  RouteEntity? get _selectedRoute => _selectedRouteId == null
      ? null
      : widget.routes.where((r) => r.id == _selectedRouteId).firstOrNull;

  @override
  void didUpdateWidget(_MapTab old) {
    super.didUpdateWidget(old);
    if (!widget.loading && old.loading) _loadStops();
  }

  @override
  void initState() {
    super.initState();
    if (!widget.loading) _loadStops();
  }

  @override
  void dispose() {
    _mapController.dispose();
    super.dispose();
  }

  Future<void> _loadStops() async {
    if (_loadingStops) return;
    setState(() => _loadingStops = true);
    final entries = await Future.wait(
      widget.routes.map((r) async {
        try {
          final stops = await ServiceLocator.getRouteStops(r.id);
          return MapEntry(r.id, stops);
        } catch (_) {
          return MapEntry(r.id, <RouteStop>[]);
        }
      }),
    );
    if (mounted) {
      setState(() {
        _stops.addEntries(entries);
        _loadingStops = false;
      });
    }
  }

  void _selectRoute(RouteEntity route) {
    final stops = _stops[route.id] ?? [];
    setState(() => _selectedRouteId = route.id);
    if (stops.isNotEmpty) {
      final avgLat = stops.map((s) => s.latitude).reduce((a, b) => a + b) / stops.length;
      final avgLng = stops.map((s) => s.longitude).reduce((a, b) => a + b) / stops.length;
      _mapController.move(LatLng(avgLat, avgLng), 14);
    }
  }

  void _deselect() => setState(() => _selectedRouteId = null);

  @override
  Widget build(BuildContext context) {
    if (widget.loading || _loadingStops) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF2D6A2D)));
    }

    final hasSelection = _selectedRouteId != null;
    final polylines = <Polyline>[];
    final markers = <Marker>[];

    for (var i = 0; i < widget.routes.length; i++) {
      final route = widget.routes[i];
      final stops = _stops[route.id] ?? [];
      if (stops.length < 2) continue;

      final isSelected = route.id == _selectedRouteId;
      final baseColor = _routeColors[i % _routeColors.length];
      final color = hasSelection && !isSelected
          ? baseColor.withOpacity(0.25)
          : baseColor;
      final strokeWidth = isSelected ? 6.0 : 3.5;
      final points = stops.map((s) => LatLng(s.latitude, s.longitude)).toList();

      polylines.add(Polyline(points: points, strokeWidth: strokeWidth, color: color));

      for (final stop in stops) {
        final markerSize = isSelected ? 30.0 : 24.0;
        markers.add(Marker(
          point: LatLng(stop.latitude, stop.longitude),
          width: markerSize,
          height: markerSize,
          child: GestureDetector(
            onTap: () => _selectRoute(route),
            child: Container(
              decoration: BoxDecoration(
                color: color,
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white, width: isSelected ? 2.5 : 1.5),
                boxShadow: [BoxShadow(color: Colors.black.withOpacity(isSelected ? 0.35 : 0.2), blurRadius: isSelected ? 5 : 3)],
              ),
              alignment: Alignment.center,
              child: Text(
                '${stop.order}',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: isSelected ? 11 : 9,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ),
        ));
      }
    }

    return Stack(
      children: [
        FlutterMap(
          mapController: _mapController,
          options: MapOptions(
            initialCenter: _center,
            initialZoom: 13,
            onTap: (_, __) => _deselect(),
          ),
          children: [
            TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: 'com.residuos.mobile',
            ),
            if (polylines.isNotEmpty) PolylineLayer(polylines: polylines),
            if (markers.isNotEmpty) MarkerLayer(markers: markers),
          ],
        ),

        // Tarjeta de ruta seleccionada
        if (_selectedRoute != null)
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: _SelectedRouteCard(
              route: _selectedRoute!,
              stops: _stops[_selectedRoute!.id] ?? [],
              onDismiss: _deselect,
            ),
          ),
      ],
    );
  }
}

class _SelectedRouteCard extends StatelessWidget {
  final RouteEntity route;
  final List<RouteStop> stops;
  final VoidCallback onDismiss;

  const _SelectedRouteCard({
    required this.route,
    required this.stops,
    required this.onDismiss,
  });

  Color get _statusColor {
    switch (route.status) {
      case RouteStatus.inProgress: return Colors.blue.shade700;
      case RouteStatus.completed: return Colors.green.shade700;
      case RouteStatus.pending: return Colors.orange.shade700;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 12, offset: Offset(0, -2))],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(route.name,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: _statusColor.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(route.statusLabel,
                    style: TextStyle(fontSize: 11, color: _statusColor, fontWeight: FontWeight.w600)),
              ),
              const SizedBox(width: 8),
              GestureDetector(
                onTap: onDismiss,
                child: const Icon(Icons.close, size: 20, color: Colors.grey),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Icon(Icons.calendar_today, size: 13, color: Colors.grey),
              const SizedBox(width: 4),
              Text(route.scheduledDate, style: const TextStyle(fontSize: 12)),
              const SizedBox(width: 12),
              const Icon(Icons.access_time, size: 13, color: Colors.grey),
              const SizedBox(width: 4),
              Text(route.scheduledTime, style: const TextStyle(fontSize: 12)),
              const SizedBox(width: 12),
              const Icon(Icons.place_outlined, size: 13, color: Colors.grey),
              const SizedBox(width: 4),
              Text('${stops.length} paradas', style: const TextStyle(fontSize: 12)),
            ],
          ),
        ],
      ),
    );
  }
}
