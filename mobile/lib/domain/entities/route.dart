enum RouteStatus { pending, inProgress, completed }

class RouteEntity {
  final String id;
  final String name;
  final String? description;
  final String? zoneId;
  final String scheduledDate;
  final String scheduledTime;
  final RouteStatus status;
  final String? operatorId;
  final String? updatedAt;

  const RouteEntity({
    required this.id,
    required this.name,
    this.description,
    this.zoneId,
    required this.scheduledDate,
    required this.scheduledTime,
    required this.status,
    this.operatorId,
    this.updatedAt,
  });

  factory RouteEntity.fromJson(Map<String, dynamic> json) {
    return RouteEntity(
      id: json['id'] as String,
      name: json['name'] as String,
      description: json['description'] as String?,
      zoneId: json['zoneId'] as String?,
      scheduledDate: json['scheduledDate'] as String,
      scheduledTime: json['scheduledTime'] as String,
      status: _parseStatus(json['status'] as String),
      operatorId: json['operatorId'] as String?,
      updatedAt: json['updatedAt'] as String?,
    );
  }

  static RouteStatus _parseStatus(String s) {
    switch (s) {
      case 'in_progress': return RouteStatus.inProgress;
      case 'completed': return RouteStatus.completed;
      default: return RouteStatus.pending;
    }
  }

  String get statusLabel {
    switch (status) {
      case RouteStatus.inProgress: return 'En progreso';
      case RouteStatus.completed: return 'Completada';
      case RouteStatus.pending: return 'Pendiente';
    }
  }
}
