import '../entities/zone.dart';

/// Algoritmo **ray casting**: determina si un punto geográfico está dentro
/// de un polígono GeoJSON disparando un rayo horizontal hacia la derecha
/// y contando cuántas veces cruza los bordes del polígono.
///
/// [lat], [lng] — coordenadas del punto a evaluar.
/// [ring] — anillo exterior del polígono en formato GeoJSON:
///         `[[lng, lat], [lng, lat], ...]` (el último punto repite al primero).
///
/// Retorna `true` si el punto está dentro del polígono (intersecciones impares).
bool isPointInPolygon(double lat, double lng, List<dynamic> ring) {
  int intersections = 0;
  for (int i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    final p1 = ring[i] as List;
    final p2 = ring[j] as List;
    final lat1 = (p1[1] as num).toDouble();
    final lng1 = (p1[0] as num).toDouble();
    final lat2 = (p2[1] as num).toDouble();
    final lng2 = (p2[0] as num).toDouble();

    if ((lat1 > lat) != (lat2 > lat) &&
        lng < (lng2 - lng1) * (lat - lat1) / (lat2 - lat1) + lng1) {
      intersections++;
    }
  }
  return intersections.isOdd;
}

/// Busca la primera zona cuyo polígono GeoJSON contiene el punto dado.
///
/// Recorre todas las zonas que tengan `geometry` definida y aplica
/// `isPointInPolygon` sobre su anillo exterior. Si ninguna zona contiene
/// el punto retorna `null`.
Zone? findZoneByPoint(List<Zone> zones, double lat, double lng) {
  for (final zone in zones) {
    final geo = zone.geometry;
    if (geo == null) continue;
    final coords = geo['coordinates'] as List?;
    if (coords == null || coords.isEmpty) continue;
    final ring = coords[0] as List;
    if (ring.length < 4) continue;
    if (isPointInPolygon(lat, lng, ring)) {
      return zone;
    }
  }
  return null;
}
