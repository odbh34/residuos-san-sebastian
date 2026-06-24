class ReportEntity {
  final String id;
  final double latitude;
  final double longitude;
  final String photoUrl;
  final String? description;
  final String status;
  final DateTime createdAt;

  const ReportEntity({
    required this.id,
    required this.latitude,
    required this.longitude,
    required this.photoUrl,
    this.description,
    required this.status,
    required this.createdAt,
  });

  factory ReportEntity.fromJson(Map<String, dynamic> json) {
    return ReportEntity(
      id: json['id'] as String,
      latitude: double.parse(json['latitude'].toString()),
      longitude: double.parse(json['longitude'].toString()),
      photoUrl: json['photoUrl'] as String,
      description: json['description'] as String?,
      status: json['status'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }
}
