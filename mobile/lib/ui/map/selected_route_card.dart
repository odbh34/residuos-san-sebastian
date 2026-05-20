import 'package:flutter/material.dart';
import '../../../domain/entities/route.dart';
import '../../../domain/entities/route_stop.dart';
import '../shared/app_colors.dart';
import '../shared/status_badge.dart';

class SelectedRouteCard extends StatelessWidget {
  final RouteEntity route;
  final List<RouteStop> stops;
  final VoidCallback onDismiss;
  final VoidCallback onPrevious;
  final VoidCallback onNext;

  const SelectedRouteCard({
    super.key,
    required this.route,
    required this.stops,
    required this.onDismiss,
    required this.onPrevious,
    required this.onNext,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: const [
          BoxShadow(color: Colors.black12, blurRadius: 10, offset: Offset(0, 2)),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  route.name,
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 16,
                    color: Colors.black87,
                  ),
                ),
              ),
              StatusBadge(status: route.status, label: route.statusLabel),
              const SizedBox(width: 12),
              GestureDetector(
                onTap: onDismiss,
                child: const Icon(Icons.close, size: 20, color: Colors.grey),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              const Icon(Icons.access_time_outlined, size: 14, color: Colors.grey),
              const SizedBox(width: 5),
              Text(
                '${route.scheduledDate}  •  ${route.scheduledTime}',
                style: const TextStyle(fontSize: 12, color: Colors.black54),
              ),
              const SizedBox(width: 14),
              const Icon(Icons.place_outlined, size: 14, color: Colors.grey),
              const SizedBox(width: 4),
              Text(
                '${stops.length} paradas',
                style: const TextStyle(fontSize: 12, color: Colors.black54),
              ),
            ],
          ),
          const Divider(height: 3, thickness: 0.5),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              TextButton.icon(
                onPressed: onPrevious,
                icon: const Icon(Icons.arrow_back_ios_new_rounded,
                    size: 14, color: AppColors.verdePrimario),
                label: const Text(
                  'Anterior',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    color: AppColors.verdePrimario,
                  ),
                ),
                style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10)),
              ),
              TextButton.icon(
                onPressed: onNext,
                icon: const Text(
                  'Siguiente',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    color: AppColors.verdePrimario,
                  ),
                ),
                label: const Icon(Icons.arrow_forward_ios_rounded,
                    size: 14, color: AppColors.verdePrimario),
                style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}