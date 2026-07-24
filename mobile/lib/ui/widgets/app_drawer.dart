import 'package:flutter/material.dart';
import '../../domain/entities/user.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';

/// Menú lateral (drawer) reutilizable para todas las pantallas autenticadas.
///
/// Muestra el nombre del usuario, foto inicial, y opciones de navegación:
/// - Dashboard
/// - Horarios de Rutas
/// - Mi Perfil
/// - Historial
/// - Cerrar Sesión
///
/// La opción activa se marca según [currentRoute].
class AppDrawer extends StatelessWidget {
  final User? user;
  final String currentRoute;

  const AppDrawer({super.key, required this.user, required this.currentRoute});

  bool get _isOperator => user?.role == UserRole.operator;

  int get _selectedIndex {
    switch (currentRoute) {
      case '/operator-dashboard':
      case '/dashboard':
        return 0;
      case '/':
        return 1;
      case '/profile':
        return 2;
      case '/historial':
      case '/my-route':
        return 3;
      default:
        return 0;
    }
  }

  Future<void> _logout(BuildContext context) async {
    await ServiceLocator.logout();
    if (context.mounted) {
      Navigator.pushNamedAndRemoveUntil(context, '/', (r) => false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: Column(
        children: [
          UserAccountsDrawerHeader(
            decoration: const BoxDecoration(color: AppColors.verdePrimario),
            accountName: Text(user?.name ?? 'Usuario'),
            accountEmail: Text(_isOperator ? 'Operador' : (user?.email ?? '')),
            currentAccountPicture: CircleAvatar(
              backgroundColor: Colors.white,
              child: Text(
                user != null && user!.name.isNotEmpty
                    ? user!.name[0].toUpperCase()
                    : '?',
                style: const TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  color: AppColors.verdePrimario,
                ),
              ),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.dashboard_outlined),
            title: const Text('Dashboard'),
            selected: _selectedIndex == 0,
            onTap: () {
              Navigator.pushReplacementNamed(
                context,
                _isOperator ? '/operator-dashboard' : '/dashboard',
              );
            },
          ),
          if (!_isOperator)
            ListTile(
              leading: const Icon(Icons.route_outlined),
              title: const Text('Horarios de Rutas'),
              selected: _selectedIndex == 1,
              onTap: () {
                Navigator.pushReplacementNamed(context, '/');
              },
            ),
          ListTile(
            leading: const Icon(Icons.person_outline),
            title: const Text('Mi Perfil'),
            selected: _selectedIndex == 2,
            onTap: () {
              Navigator.pushReplacementNamed(context, '/profile');
            },
          ),
          ListTile(
            leading: Icon(_isOperator ? Icons.local_shipping_outlined : Icons.history),
            title: Text(_isOperator ? 'Mis Rutas' : 'Historial'),
            selected: _selectedIndex == 3,
            onTap: () {
              Navigator.pushReplacementNamed(
                context,
                _isOperator ? '/my-route' : '/historial',
              );
            },
          ),
          const Spacer(),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.logout, color: Colors.red),
            title: const Text(
              'Cerrar Sesión',
              style: TextStyle(color: Colors.red),
            ),
            onTap: () => _logout(context),
          ),
          const SizedBox(height: 12),
        ],
      ),
    );
  }
}
