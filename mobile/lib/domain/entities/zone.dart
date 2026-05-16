enum Shift { morning, afternoon, night }

class Zone {
  final String id;
  final int number;
  final String name;
  final String collectionDays;
  final String collectionTime;
  final Shift shift;
  final List<String> neighborhoods;

  const Zone({
    required this.id,
    required this.number,
    required this.name,
    required this.collectionDays,
    required this.collectionTime,
    required this.shift,
    required this.neighborhoods,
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
    );
  }
}
