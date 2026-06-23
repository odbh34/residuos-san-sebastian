/// Turno de recolección: mañana, tarde o noche.
enum Shift { morning, afternoon, night }

/// Representa una zona de recolección del distrito de San Sebastián.
///
/// Cada zona tiene un polígono GeoJSON en [geometry] que define sus límites
/// geográficos, usado para calcular el centroide y ordenar por cercanía
/// a la ubicación del usuario.
class Zone {
  final String id;
  final int number;
  final String name;
  final String collectionDays;
  final String collectionTime;
  final Shift shift;
  final List<String> neighborhoods;

  /// Polígono GeoJSON (tipo "Polygon") que delimita la zona.
  /// Ej: { "type": "Polygon", "coordinates": [[ [lng, lat], ... ]] }
  final Map<String, dynamic>? geometry;

  const Zone({
    required this.id,
    required this.number,
    required this.name,
    required this.collectionDays,
    required this.collectionTime,
    required this.shift,
    required this.neighborhoods,
    this.geometry,
  });

  factory Zone.fromJson(Map<String, dynamic> json) {
    return Zone(
      id: json['id'] as String,
      number: json['number'] as int,
      name: json['name'] as String,
      collectionDays: json['collectionDays'] as String,
      collectionTime: json['collectionTime'] as String,
      shift: Shift.values.firstWhere(
        (e) => e.name == json['shift'],
        orElse: () => Shift.morning,
      ),
      neighborhoods: List<String>.from(json['neighborhoods'] as List),
      geometry: json['geometry'] as Map<String, dynamic>?,
    );
  }

  /// Calcula el centroide (lat, lng) del polígono GeoJSON de la zona.
  ///
  /// Usa el promedio de todos los vértices del polígono, excluyendo el punto
  /// de cierre (último vértice si es igual al primero).
  (double lat, double lng)? get centroid {
    final geo = geometry;
    if (geo == null) return null;
    final coords = geo['coordinates'] as List?;
    if (coords == null || coords.isEmpty) return null;
    final ring = coords[0] as List;
    if (ring.length < 4) return null;

    double sumLat = 0, sumLng = 0;
    int count = 0;
    for (final point in ring) {
      final pt = point as List;
      if (pt.length >= 2) {
        // GeoJSON usa orden [longitud, latitud]
        sumLng += (pt[0] as num).toDouble();
        sumLat += (pt[1] as num).toDouble();
        count++;
      }
    }

    // Excluye el punto de cierre (último = primero)
    if (count > 1) {
      final first = ring[0] as List;
      final last = ring[count - 1] as List;
      if (first[0] == last[0] && first[1] == last[1]) {
        sumLng -= (last[0] as num).toDouble();
        sumLat -= (last[1] as num).toDouble();
        count--;
      }
    }

    if (count == 0) return null;
    return (sumLat / count, sumLng / count);
  }
}
