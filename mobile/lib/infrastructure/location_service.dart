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

  /// Solicita ubicación de forma obligatoria para iniciar una ruta.
  /// A diferencia de [getCurrentPosition], no permite saltar el permiso.
  /// Retorna `null` solo si el permiso fue denegado permanentemente.
  static Future<Position?> getCurrentPositionMandatory(BuildContext context) async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      await _showGpsRequiredDialog(context);
      return null;
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      final granted = await _showMandatoryPermissionRationale(context);
      if (!granted) return null;
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        await _showCannotProceedDialog(context);
        return null;
      }
    }

    if (permission == LocationPermission.deniedForever) {
      await _showPermissionPermanentlyDeniedDialog(context);
      return null;
    }

    return Geolocator.getCurrentPosition();
  }

  static Future<void> _showGpsRequiredDialog(BuildContext context) async {
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('GPS requerido'),
        content: const Text(
          'Para iniciar la ruta debes tener el GPS activado.\n\n'
          'Actívalo desde los ajustes de tu dispositivo e intenta nuevamente.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Entendido'),
          ),
        ],
      ),
    );
  }

  static Future<bool> _showMandatoryPermissionRationale(BuildContext context) async {
    final result = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Ubicación obligatoria'),
        content: const Text(
          'Para iniciar la ruta de recolección es OBLIGATORIO '
          'compartir tu ubicación.\n\n'
          'La coordenada se usará únicamente para verificar '
          'que el GPS esté activo y no será almacenada.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Activar ubicación'),
          ),
        ],
      ),
    );
    return result ?? false;
  }

  static Future<void> _showCannotProceedDialog(BuildContext context) async {
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Ubicación necesaria'),
        content: const Text(
          'No puedes iniciar la ruta sin activar la ubicación.\n\n'
          'Intenta nuevamente y concede el permiso cuando el sistema lo solicite.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Entendido'),
          ),
        ],
      ),
    );
  }

  static Future<void> _showPermissionPermanentlyDeniedDialog(BuildContext context) async {
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Permiso denegado permanentemente'),
        content: const Text(
          'El permiso de ubicación está denegado permanentemente.\n\n'
          'Para iniciar la ruta, ve a Ajustes > Permisos y activa la ubicación.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Entendido'),
          ),
        ],
      ),
    );
  }
}
