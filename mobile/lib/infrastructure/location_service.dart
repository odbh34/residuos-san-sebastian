import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';

/// Servicio de geolocalización con enfoque de privacidad (Ley N.° 29733).
///
/// Obtiene la ubicación del dispositivo solo si el usuario concede permiso
/// explícito. Muestra un diálogo explicativo indicando que la coordenada
/// se usará únicamente en el dispositivo para ordenar zonas y no será
/// enviada ni almacenada en ningún servidor.
class LocationService {
  /// Solicita permiso de ubicación y retorna la posición actual.
  /// Retorna `null` si el usuario deniega o el GPS está desactivado.
  static Future<Position?> getCurrentPosition(BuildContext context) async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      _showServiceDisabledMessage(context);
      return null;
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      // Muestra el diálogo de privacidad antes de pedir el permiso
      final granted = await _showPermissionRationale(context);
      if (!granted) return null;
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) return null;
    }

    if (permission == LocationPermission.deniedForever) {
      _showPermissionPermanentlyDenied(context);
      return null;
    }

    return Geolocator.getCurrentPosition();
  }

  /// Diálogo explicativo obligatorio antes de solicitar ubicación.
  /// Indica que la coordenada NO se envía ni almacena (Ley 29733).
  static Future<bool> _showPermissionRationale(BuildContext context) async {
    final result = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Ubicación para sugerir tu zona'),
        content: const Text(
          'Para mostrarte las zonas de recolección más cercanas, '
          'necesitamos acceder a tu ubicación aproximada.\n\n'
          'Tu coordenada se usará ÚNICAMENTE en este dispositivo '
          'para ordenar la lista de zonas y NO será enviada ni '
          'almacenada en ningún servidor, en cumplimiento de la '
          'Ley N.° 29733 de Protección de Datos Personales.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('No, gracias'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Aceptar'),
          ),
        ],
      ),
    );
    return result ?? false;
  }

  static void _showServiceDisabledMessage(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Activa el GPS para sugerir zonas cercanas'),
      ),
    );
  }

  static void _showPermissionPermanentlyDenied(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Permiso de ubicación denegado permanentemente. '
            'Actívalo desde Ajustes del dispositivo para usar esta función.'),
      ),
    );
  }
}
