import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/zone.dart';
import '../shared/app_colors.dart';

/// Paleta de colores para distinguir cada zona en el mapa.
/// Se asigna cíclicamente según el índice de la zona en la lista.
final _palette = [
  const Color(0xFFef4444),
  const Color(0xFF3b82f6),
  const Color(0xFF22c55e),
  const Color(0xFFf59e0b),
  const Color(0xFF8b5cf6),
  const Color(0xFFec4899),
  const Color(0xFF14b8a6),
  const Color(0xFFf97316),
  const Color(0xFF6366f1),
  const Color(0xFF84cc16),
  const Color(0xFF06b6d4),
  const Color(0xFFd946ef),
  const Color(0xFF10b981),
  const Color(0xFFeab308),
  const Color(0xFF64748b),
  const Color(0xFFfb923c),
  const Color(0xFFa855f7),
];

/// Convierte un anillo GeoJSON (`[[lng, lat], ...]`) a una lista de `LatLng`.
List<LatLng> _geoRingToLatLngs(List<dynamic> ring) {
  return ring.map((pt) {
    final p = pt as List;
    return LatLng((p[1] as num).toDouble(), (p[0] as num).toDouble());
  }).toList();
}

/// Calcula el bounding box que contiene todos los polígonos de las zonas.
/// Retorna `null` si ninguna zona tiene geometría válida.
LatLngBounds? _zoneBounds(List<Zone> zones) {
  if (zones.isEmpty) return null;
  double? n, s, e, w;
  for (final zone in zones) {
    final ring = zone.geometry?['coordinates']?[0] as List?;
    if (ring == null) continue;
    for (final pt in ring) {
      final p = pt as List;
      final lat = (p[1] as num).toDouble();
      final lng = (p[0] as num).toDouble();
      n = n == null ? lat : max(n, lat);
      s = s == null ? lat : min(s, lat);
      e = e == null ? lng : max(e, lng);
      w = w == null ? lng : min(w, lng);
    }
  }
  if (n == null) return null;
  return LatLngBounds(LatLng(s!, w!), LatLng(n, e!));
}

/// Mapa de previsualización que dibuja los polígonos de todas las zonas
/// sobre OpenStreetMap y opcionalmente un marcador con la ubicación del usuario.
///
/// La zona coincidente con [selectedZoneName] se resalta con mayor opacidad
/// y borde más grueso. Si [userPosition] no es `null` se agrega un marcador
/// verde con ícono de persona. El mapa auto-ajusta su zoom y centro para
/// abarcar todos los polígonos mediante `CameraFit.bounds`.
///
/// [onZoneTapped] se invoca cuando el usuario toca el mapa. La coordenada
/// del toque se pasa como `LatLng` para que el padre ejecute point-in-polygon.
class ZoneMapPreview extends StatelessWidget {
  final List<Zone> zones;
  final String? selectedZoneName;
  final LatLng? userPosition;
  final void Function(LatLng point)? onZoneTapped;
  final bool showFill;

  const ZoneMapPreview({
    super.key,
    required this.zones,
    this.selectedZoneName,
    this.userPosition,
    this.onZoneTapped,
    this.showFill = true,
  });

  @override
  Widget build(BuildContext context) {
    final polygons = <Polygon>[];
    final markers = <Marker>[];
    final zoneList = zones;

    for (int i = 0; i < zoneList.length; i++) {
      final zone = zoneList[i];
      final geo = zone.geometry;
      if (geo == null) continue;
      final coords = geo['coordinates'] as List?;
      if (coords == null || coords.isEmpty) continue;
      final ring = coords[0] as List;
      if (ring.length < 4) continue;

      final isSelected = zone.name == selectedZoneName;
      final color = _palette[i % _palette.length];

      polygons.add(Polygon(
        points: _geoRingToLatLngs(ring),
        color: showFill
            ? (isSelected ? color.withOpacity(0.35) : color.withOpacity(0.12))
            : Colors.transparent,
        borderColor: isSelected ? color : color.withOpacity(0.5),
        borderStrokeWidth: isSelected ? 3.5 : 1.5,
      ));
    }

    if (userPosition != null) {
      markers.add(Marker(
        point: userPosition!,
        width: 36,
        height: 36,
        child: Container(
          decoration: BoxDecoration(
            color: AppColors.verdePrimario,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 3),
            boxShadow: const [
              BoxShadow(color: Colors.black26, blurRadius: 6, offset: Offset(0, 2)),
            ],
          ),
          alignment: Alignment.center,
          child: const Icon(Icons.person_pin, color: Colors.white, size: 20),
        ),
      ));
    }

    final bounds = _zoneBounds(zoneList);
    final options = MapOptions(
      initialCenter: const LatLng(-13.5350, -71.9147),
      initialZoom: 13,
      initialCameraFit: bounds != null
          ? CameraFit.bounds(bounds: bounds, padding: const EdgeInsets.all(24))
          : null,
      onTap: (_, latlng) => onZoneTapped?.call(latlng),
    );

    return ClipRRect(
      borderRadius: BorderRadius.circular(10),
      child: SizedBox(
        height: 220,
        child: FlutterMap(
          options: options,
          children: [
            TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: 'com.residuos.mobile',
            ),
            if (polygons.isNotEmpty) PolygonLayer(polygons: polygons),
            if (markers.isNotEmpty) MarkerLayer(markers: markers),
          ],
        ),
      ),
    );
  }
}
