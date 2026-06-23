import 'package:flutter/material.dart';
import '../../domain/entities/user.dart';
import '../../domain/entities/zone.dart';
import '../../domain/utils/point_in_polygon.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import '../widgets/app_drawer.dart';
import '../widgets/zone_map_preview.dart';

/// Pantalla de perfil del ciudadano.
///
/// Permite:
/// - Ver la zona asignada actualmente
/// - Cambiar de zona de recolección
/// - Eliminar la cuenta y todos los datos personales (Ley N.° 29733)
///
/// Incluye el [AppDrawer] para navegación entre secciones.
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  User? _user;
  List<Zone> _zones = [];
  bool _loading = true;
  bool _changingZone = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final user = await ServiceLocator.getSavedUser();
      final zones = await ServiceLocator.getZones();
      if (mounted) setState(() {
        _user = user;
        _zones = zones;
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  String? get _currentZoneName => _user?.zone;

  /// Abre un diálogo con mapa interactivo para seleccionar una nueva zona.
  /// Si cambia exitosamente, actualiza el estado local y el storage.
  Future<void> _changeZone() async {
    final oldZone = _currentZoneName;
    String? selected = oldZone;

    final result = await showDialog<String>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Cambiar zona'),
          content: SizedBox(
            width: double.maxFinite,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Selecciona tu nueva zona de recolección',
                  style: TextStyle(fontSize: 13, color: Colors.grey),
                ),
                const SizedBox(height: 12),
                // Mapa interactivo con polígonos de zonas
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: SizedBox(
                    height: 200,
                    child: ZoneMapPreview(
                      zones: _zones,
                      selectedZoneName: selected,
                      onZoneTapped: (latlng) {
                        final zone = findZoneByPoint(
                          _zones, latlng.latitude, latlng.longitude,
                        );
                        if (zone != null) setDialogState(() => selected = zone.name);
                      },
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  height: 200,
                  child: ListView.separated(
                    itemCount: _zones.length,
                    separatorBuilder: (_, __) => const Divider(height: 1),
                    itemBuilder: (_, i) {
                      final zone = _zones[i];
                      return ListTile(
                        dense: true,
                        title: Text(zone.name),
                        subtitle: Text(
                          '${zone.collectionDays} • ${zone.collectionTime}',
                          style: const TextStyle(fontSize: 11),
                        ),
                        trailing: selected == zone.name
                            ? const Icon(Icons.check_circle, color: AppColors.verdeLogin)
                            : null,
                        onTap: () => setDialogState(() => selected = zone.name),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancelar'),
            ),
            FilledButton(
              onPressed: selected != null ? () => Navigator.pop(ctx, selected) : null,
              child: const Text('Guardar'),
            ),
          ],
        ),
      ),
    );

    if (result == null || result == oldZone || _user == null) return;

    setState(() => _changingZone = true);
    try {
      await ServiceLocator.updateUserZone(_user!.id, result);
      if (mounted) {
        setState(() {
          _user = User(
            id: _user!.id,
            name: _user!.name,
            email: _user!.email,
            role: _user!.role,
            zone: result,
          );
          _changingZone = false;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Zona actualizada correctamente'),
            backgroundColor: AppColors.verdePrimario,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() => _changingZone = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error: ${e.toString().replaceFirst('Exception: ', '')}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey.shade50,
      appBar: AppBar(
        backgroundColor: AppColors.verdeLogin,
        foregroundColor: Colors.white,
        title: const Text('Mi Perfil'),
      ),
      drawer: _user != null ? AppDrawer(user: _user, currentRoute: '/profile') : null,
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppColors.verdeLogin))
          : _user == null
              ? const Center(child: Text('No se pudo cargar el perfil'))
              : _buildContent(),
    );
  }

  Widget _buildContent() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        children: [
          CircleAvatar(
            radius: 36,
            backgroundColor: AppColors.verdeLogin.withOpacity(0.15),
            child: Text(
              _user!.name.isNotEmpty ? _user!.name[0].toUpperCase() : '?',
              style: const TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.bold,
                color: AppColors.verdeLogin,
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            _user!.name,
            style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
          ),
          Text(
            _user!.email,
            style: const TextStyle(fontSize: 13, color: Colors.grey),
          ),
          const SizedBox(height: 32),

          Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.map_outlined, color: AppColors.verdeLogin),
                  title: const Text('Zona asignada'),
                  subtitle: Text(
                    _currentZoneName ?? 'Sin zona asignada',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  trailing: _changingZone
                      ? const SizedBox(
                          width: 20, height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : null,
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.edit_outlined, color: AppColors.verdeLogin),
                  title: const Text('Cambiar zona'),
                  onTap: _changeZone,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
