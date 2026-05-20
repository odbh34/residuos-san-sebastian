import 'package:flutter/material.dart';
import '../../../domain/entities/route.dart';
import 'app_colors.dart';

/// Badge de estado (PENDIENTE / EN CURSO / COMPLETADO) reutilizable.
class StatusBadge extends StatelessWidget {
  final RouteStatus status;
  final String label;

  const StatusBadge({super.key, required this.status, required this.label});

  @override
  Widget build(BuildContext context) {
    final Color colorFondo;
    final Color colorTexto;

    switch (status) {
      case RouteStatus.inProgress:
        colorFondo = AppColors.verdeIniciado;
        colorTexto = AppColors.verdePrimario;
        break;
      case RouteStatus.completed:
        colorFondo = AppColors.rojoFinalizado;
        colorTexto = AppColors.rojoAccion;
        break;
      case RouteStatus.pending:
        colorFondo = AppColors.celestePendiente;
        colorTexto = AppColors.azulPendiente;
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: colorFondo,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label.toUpperCase(),
        style: TextStyle(
          color: colorTexto,
          fontWeight: FontWeight.bold,
          fontSize: 11,
          letterSpacing: 0.3,
        ),
      ),
    );
  }
}