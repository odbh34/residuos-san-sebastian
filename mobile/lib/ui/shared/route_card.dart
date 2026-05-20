import 'package:flutter/material.dart';
import '../../../domain/entities/route.dart';
import 'status_badge.dart';

/// Tarjeta de ruta reutilizable para listas públicas y del operador.
///
/// - [onTap] es opcional: si se omite, la tarjeta no es interactiva
///   (caso pantalla pública). Si se provee, se envuelve en [InkWell]
///   (caso pantalla del operador).
class RouteCard extends StatelessWidget {
  final RouteEntity route;
  final VoidCallback? onTap;

  const RouteCard({super.key, required this.route, this.onTap});

  @override
  Widget build(BuildContext context) {
    final isCompleted = route.status == RouteStatus.completed;

    final content = Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  route.name,
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 16,
                    color: isCompleted ? Colors.grey : Colors.black87,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              StatusBadge(status: route.status, label: route.statusLabel),
            ],
          ),
          if (route.description != null) ...[
            const SizedBox(height: 6),
            Text(
              route.description!,
              style: const TextStyle(
                fontSize: 13,
                color: Color(0xFF616161),
                height: 1.3,
              ),
            ),
          ],
          const SizedBox(height: 14),
          Row(
            children: [
              const Icon(Icons.access_time_outlined, size: 15, color: Colors.black54),
              const SizedBox(width: 6),
              Text(
                '${route.scheduledDate}  •  ${route.scheduledTime}',
                style: const TextStyle(
                  fontSize: 12,
                  color: Colors.black54,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ],
      ),
    );

    final card = Card(
      margin: const EdgeInsets.only(bottom: 12),
      color: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: 2,
      shadowColor: Colors.black12,
      child: onTap != null
          ? InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(16),
              child: content,
            )
          : content,
    );

    return card;
  }
}