enum UserRole { admin, operator, citizen }

class User {
  final String id;
  final String name;
  final String email;
  final UserRole role;
  final String? zone;
  final String? dni;

  const User({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.zone,
    this.dni,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] as String,
      name: json['name'] as String,
      email: json['email'] as String,
      role: UserRole.values.firstWhere(
        (e) => e.name == json['role'],
        orElse: () => UserRole.citizen,
      ),
      zone: json['zone'] as String?,
      dni: json['dni'] as String?,
    );
  }
}

class LoginResponse {
  final String accessToken;
  final User user;

  const LoginResponse({required this.accessToken, required this.user});

  factory LoginResponse.fromJson(Map<String, dynamic> json) {
    return LoginResponse(
      accessToken: json['access_token'] as String,
      user: User.fromJson(json['user'] as Map<String, dynamic>),
    );
  }
}
