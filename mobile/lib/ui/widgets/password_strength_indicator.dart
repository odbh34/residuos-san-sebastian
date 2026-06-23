import 'package:flutter/material.dart';

/// Niveles de fortaleza de contraseña.
enum Strength { weak, fair, good, strong }

/// Evalúa la fortaleza de una contraseña según:
/// - Longitud >= 8 (obligatorio)
/// - Presencia de mayúsculas, minúsculas, números y símbolos
/// - Longitud >= 12 (bonificación)
Strength _strength(String pwd) {
  if (pwd.length < 8) return Strength.weak;
  int score = 0;
  if (pwd.contains(RegExp(r'[A-Z]'))) score++;
  if (pwd.contains(RegExp(r'[a-z]'))) score++;
  if (pwd.contains(RegExp(r'[0-9]'))) score++;
  if (pwd.contains(RegExp(r'[^A-Za-z0-9]'))) score++;
  if (pwd.length >= 12) score++;
  if (score <= 1) return Strength.weak;
  if (score == 2) return Strength.fair;
  if (score <= 4) return Strength.good;
  return Strength.strong;
}

/// Indicador visual de fortaleza de contraseña en tiempo real.
///
/// Muestra una barra de progreso coloreada y una etiqueta
/// (Débil / Regular / Buena / Fuerte) debajo del campo de contraseña.
class PasswordStrengthIndicator extends StatelessWidget {
  final String password;

  const PasswordStrengthIndicator({super.key, required this.password});

  @override
  Widget build(BuildContext context) {
    if (password.isEmpty) return const SizedBox.shrink();

    final s = _strength(password);
    final (label, color, fraction) = switch (s) {
      Strength.weak => ('Débil', Colors.red.shade400, 0.25),
      Strength.fair => ('Regular', Colors.orange.shade400, 0.5),
      Strength.good => ('Buena', Colors.lightGreen.shade600, 0.75),
      Strength.strong => ('Fuerte', Colors.green.shade700, 1.0),
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: LinearProgressIndicator(
            value: fraction,
            backgroundColor: Colors.grey.shade200,
            color: color,
            minHeight: 4,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          'Fortaleza: $label',
          style: TextStyle(fontSize: 11, color: color),
        ),
      ],
    );
  }
}
