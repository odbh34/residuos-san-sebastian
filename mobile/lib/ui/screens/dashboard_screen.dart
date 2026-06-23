import 'package:flutter/material.dart';
import '../../domain/entities/user.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import '../widgets/app_drawer.dart';

/// Pantalla principal del dashboard del ciudadano.
///
/// Muestra un mensaje de bienvenida y la zona asignada.
/// Incluye el [AppDrawer] con acceso a:
/// - Horarios de Rutas
/// - Mi Perfil (cambiar zona)
/// - Cerrar Sesión
class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  User? _user;
  String? _userZone;

  @override
  void initState() {
    super.initState();
    _loadUser();
  }

  Future<void> _loadUser() async {
    final user = await ServiceLocator.getSavedUser();
    if (mounted) setState(() {
      _user = user;
      _userZone = user?.zone;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.fondoPantalla,
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        foregroundColor: Colors.white,
        title: const Text('Dashboard'),
      ),
      drawer: AppDrawer(user: _user, currentRoute: '/dashboard'),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                Icons.dashboard_outlined,
                size: 64,
                color: AppColors.verdePrimario.withOpacity(0.3),
              ),
              const SizedBox(height: 16),
              Text(
                'Bienvenido, ${_user?.name.split(' ').first ?? 'Ciudadano'}',
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: AppColors.verdePrimario,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Este es tu dashboard momentáneo.\n'
                'Usa el menú lateral para navegar.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, color: Colors.grey),
              ),
              if (_userZone != null) ...[
                const SizedBox(height: 24),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: AppColors.verdeLogin.withOpacity(0.08),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.verdeLogin.withOpacity(0.2)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.map_outlined, color: AppColors.verdeLogin, size: 20),
                      const SizedBox(width: 8),
                      Text(
                        'Tu zona: $_userZone',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          color: AppColors.verdeLogin,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
