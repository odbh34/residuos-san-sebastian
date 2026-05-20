import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../../domain/entities/route.dart';
import '../../../domain/entities/route_stop.dart';
import '../../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import 'selected_route_card.dart';

const _center = LatLng(-13.5350, -71.9147);

const _routeColors = [
  Color(0xFFef4444),
  Color(0xFF3b82f6),
  Color(0xFF22c55e),
  Color(0xFFf59e0b),
  Color(0xFF8b5cf6),
  Color(0xFFec4899),
  Color(0xFF14b8a6),
  Color(0xFFf97316),
];

class RoutesMap extends StatefulWidget {
  final List<RouteEntity> routes;

  const RoutesMap({super.key, required this.routes});

  @override
  State<RoutesMap> createState() => _RoutesMapState();
}

class _RoutesMapState extends State<RoutesMap> {
  final Map<String, List<RouteStop>> _stops = {};
  final MapController _mapController = MapController();
  bool _loadingStops = false;
  int? _selectedRouteIndex;

  RouteEntity? get _selectedRoute =>
      _selectedRouteIndex == null ? null : widget.routes[_selectedRouteIndex!];

  @override
  void initState() {
    super.initState();
    _loadStops();
  }

  @override
  void didUpdateWidget(RoutesMap old) {
    super.didUpdateWidget(old);
    if (old.routes != widget.routes) {
      _loadStops();
    }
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
          return MapEntry(r.id, await ServiceLocator.getRouteStops(r.id));
        } catch (_) {
          return MapEntry(r.id, <RouteStop>[]);
        }
      }),
    );
    if (mounted) {
      setState(() {
        _stops
          ..clear()
          ..addEntries(entries);
        _loadingStops = false;
        _selectedRouteIndex = null;
      });
    }
  }

  void _centerMapOnRoute(String routeId) {
    final stops = _stops[routeId] ?? [];
    if (stops.isNotEmpty) {
      final avgLat = stops.map((s) => s.latitude).reduce((a, b) => a + b) / stops.length;
      final avgLng = stops.map((s) => s.longitude).reduce((a, b) => a + b) / stops.length;
      _mapController.move(LatLng(avgLat, avgLng), 14);
    }
  }

  void _navigateSelection(int direction) {
    if (widget.routes.isEmpty || _selectedRouteIndex == null) return;
    setState(() {
      int next = _selectedRouteIndex! + direction;
      if (next >= widget.routes.length) next = 0;
      if (next < 0) next = widget.routes.length - 1;
      _selectedRouteIndex = next;
      _centerMapOnRoute(widget.routes[next].id);
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_loadingStops) {
      return const Center(child: CircularProgressIndicator(color: AppColors.verdePrimario));
    }

    final hasSelection = _selectedRouteIndex != null;
    final polylines = <Polyline>[];
    final markers = <Marker>[];

    for (var i = 0; i < widget.routes.length; i++) {
      final route = widget.routes[i];
      final stops = _stops[route.id] ?? [];
      if (stops.length < 2) continue;

      final isSelected = i == _selectedRouteIndex;
      final baseColor = hasSelection && isSelected
          ? AppColors.verdePrimario
          : _routeColors[i % _routeColors.length];
      final color = hasSelection && !isSelected ? baseColor.withOpacity(0.20) : baseColor;
      final strokeWidth = isSelected ? 5.5 : 3.5;
      final points = stops.map((s) => LatLng(s.latitude, s.longitude)).toList();

      polylines.add(Polyline(points: points, strokeWidth: strokeWidth, color: color));

      for (final stop in stops) {
        final markerSize = isSelected ? 28.0 : 24.0;
        markers.add(Marker(
          point: LatLng(stop.latitude, stop.longitude),
          width: markerSize,
          height: markerSize,
          child: GestureDetector(
            onTap: () {
              setState(() => _selectedRouteIndex = i);
              _centerMapOnRoute(route.id);
            },
            child: Container(
              decoration: BoxDecoration(
                color: color,
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white, width: 2),
                boxShadow: const [
                  BoxShadow(color: Colors.black12, blurRadius: 4, offset: Offset(0, 2)),
                ],
              ),
              alignment: Alignment.center,
              child: Text(
                '${stop.order}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 10,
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
            onTap: (_, __) => setState(() => _selectedRouteIndex = null),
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
        if (_selectedRoute != null)
          Positioned(
            top: 16,
            left: 12,
            right: 12,
            child: SelectedRouteCard(
              route: _selectedRoute!,
              stops: _stops[_selectedRoute!.id] ?? [],
              onDismiss: () => setState(() => _selectedRouteIndex = null),
              onPrevious: () => _navigateSelection(-1),
              onNext: () => _navigateSelection(1),
            ),
          ),
      ],
    );
  }
}