import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/route_stop.dart';

const _center = LatLng(-13.5350, -71.9147);

class RouteStopsMap extends StatelessWidget {
  final List<RouteStop> stops;
  final Color color;
  final double zoom;

  const RouteStopsMap({
    super.key,
    required this.stops,
    this.color = const Color(0xFF2D6A2D),
    this.zoom = 14,
  });

  @override
  Widget build(BuildContext context) {
    final points = stops.map((s) => LatLng(s.latitude, s.longitude)).toList();

    return FlutterMap(
      options: MapOptions(
        initialCenter: _center,
        initialZoom: zoom,
        // Si hay paradas, calcula el encuadre óptimo automáticamente con un margen de padding
        initialCameraFit: points.isNotEmpty
            ? CameraFit.bounds(
                bounds: LatLngBounds.fromPoints(points),
                padding: const EdgeInsets.all(36), // Margen interno para que los marcadores no toquen el borde
              )
            : null,
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.residuos.mobile',
        ),
        if (stops.length >= 2)
          PolylineLayer(
            polylines: [
              Polyline(points: points, strokeWidth: 4, color: color),
            ],
          ),
        MarkerLayer(
          markers: stops.map((stop) => Marker(
            point: LatLng(stop.latitude, stop.longitude),
            width: 30,
            height: 30,
            child: _NumberedMarker(order: stop.order, color: color),
          )).toList(),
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