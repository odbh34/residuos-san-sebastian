class RouteStop {
  final String id;
  final String routeId;
  final int order;
  final double latitude;
  final double longitude;
  final String? label;

  const RouteStop({
    required this.id,
    required this.routeId,
    required this.order,
    required this.latitude,
    required this.longitude,
    this.label,
  });

  factory RouteStop.fromJson(Map<String, dynamic> json) {
    return RouteStop(
      id: json['id'] as String,
      routeId: json['routeId'] as String,
      order: json['order'] as int,
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      label: json['label'] as String?,
    );
  }
}
