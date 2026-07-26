import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/route_simulation.dart';

const _center = LatLng(-13.5350, -71.9147);

class RouteStopsMap extends StatefulWidget {
  final List<RouteStop> stops;
  final Color color;
  final double zoom;
  final bool simulate;
  final VoidCallback? onSimulationComplete;

  const RouteStopsMap({
    super.key,
    required this.stops,
    this.color = const Color(0xFF2D6A2D),
    this.zoom = 14,
    this.simulate = false,
    this.onSimulationComplete,
  });

  @override
  State<RouteStopsMap> createState() => _RouteStopsMapState();
}

class _RouteStopsMapState extends State<RouteStopsMap> {
  LatLng? _operatorLocation;

  @override
  void initState() {
    super.initState();
    if (RouteSimulation.instance.isRunning) {
      _operatorLocation = RouteSimulation.instance.position;
      RouteSimulation.instance.positionNotifier.addListener(_onSimPositionChanged);
      RouteSimulation.instance.statusNotifier.addListener(_onSimStatusChanged);
    } else if (!widget.simulate) {
      _fetchOperatorLocation();
    }
  }

  @override
  void didUpdateWidget(RouteStopsMap old) {
    super.didUpdateWidget(old);
    if (widget.simulate && !old.simulate) {
      RouteSimulation.instance.positionNotifier.addListener(_onSimPositionChanged);
      RouteSimulation.instance.statusNotifier.addListener(_onSimStatusChanged);
    }
  }

  void _onSimPositionChanged() {
    if (mounted) {
      setState(() => _operatorLocation = RouteSimulation.instance.position);
    }
  }

  void _onSimStatusChanged() {
    if (RouteSimulation.instance.isCompleted && mounted) {
      setState(() => _operatorLocation = RouteSimulation.instance.position);
      widget.onSimulationComplete?.call();
    }
  }

  Future<void> _fetchOperatorLocation() async {
    final permission = await Geolocator.checkPermission();
    if (permission != LocationPermission.whileInUse && permission != LocationPermission.always) {
      return;
    }
    final enabled = await Geolocator.isLocationServiceEnabled();
    if (!enabled) return;
    try {
      final pos = await Geolocator.getCurrentPosition();
      if (mounted) {
        setState(() => _operatorLocation = LatLng(pos.latitude, pos.longitude));
      }
    } catch (_) {}
  }

  @override
  void dispose() {
    RouteSimulation.instance.positionNotifier.removeListener(_onSimPositionChanged);
    RouteSimulation.instance.statusNotifier.removeListener(_onSimStatusChanged);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final points = widget.stops.map((s) => LatLng(s.latitude, s.longitude)).toList();

    return FlutterMap(
      options: MapOptions(
        initialCenter: _center,
        initialZoom: widget.zoom,
        initialCameraFit: points.isNotEmpty
            ? CameraFit.bounds(
                bounds: LatLngBounds.fromPoints(points),
                padding: const EdgeInsets.all(36),
              )
            : null,
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.residuos.mobile',
        ),
        if (widget.stops.length >= 2)
          PolylineLayer(
            polylines: [
              Polyline(points: points, strokeWidth: 4, color: widget.color),
            ],
          ),
        MarkerLayer(
          markers: [
            ...widget.stops.map((stop) => Marker(
              point: LatLng(stop.latitude, stop.longitude),
              width: 30,
              height: 30,
              child: _NumberedMarker(order: stop.order, color: widget.color),
            )),
            if (_operatorLocation != null)
              Marker(
                point: _operatorLocation!,
                width: 80,
                height: 80,
                alignment: Alignment.center,
                child: const _PulsingDot(),
              ),
          ],
        ),
      ],
    );
  }
}

class _NumberedMarker extends StatelessWidget {
  final int order;
  final Color color;
  const _NumberedMarker({required this.order, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white, width: 2),
        boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 4, offset: Offset(0, 2))],
      ),
      alignment: Alignment.center,
      child: Text(
        '$order',
        style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold),
      ),
    );
  }
}

class _PulsingDot extends StatefulWidget {
  const _PulsingDot();

  @override
  State<_PulsingDot> createState() => _PulsingDotState();
}

class _PulsingDotState extends State<_PulsingDot> with SingleTickerProviderStateMixin {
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
