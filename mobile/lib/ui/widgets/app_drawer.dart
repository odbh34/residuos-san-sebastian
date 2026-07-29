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
      case '/my-zone':
        return 1;
      case '/':
        return 2;
      case '/profile':
        return 3;
      case '/historial':
      case '/my-route':
        return 4;
      case '/zone-detail':
        return 5;
      default:
        return 0;
    }
  }

  Future<void> _logout(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Cerrar Sesión'),
        content: const Text('¿Estás seguro que deseas cerrar sesión?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancelar'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Confirmar', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirmed == true && context.mounted) {
      await ServiceLocator.logout();
      if (context.mounted) {
        Navigator.pushNamedAndRemoveUntil(context, '/home', (r) => false);
      }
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
              leading: const Icon(Icons.person_pin_circle_outlined),
              title: const Text('Mi Zona'),
              selected: _selectedIndex == 1,
              onTap: () {
                Navigator.pushReplacementNamed(context, '/my-zone');
              },
            ),
          if (!_isOperator)
            ListTile(
              leading: const Icon(Icons.route_outlined),
              title: const Text('Horarios de Rutas'),
              selected: _selectedIndex == 2,
              onTap: () {
                Navigator.pushReplacementNamed(context, '/');
              },
            ),
          if (!_isOperator)
            ListTile(
              leading: const Icon(Icons.map_outlined),
              title: const Text('Seguimiento en Tiempo Real'),
              selected: _selectedIndex == 5,
              onTap: () {
                Navigator.pushReplacementNamed(context, '/zone-detail');
              },
            ),
          ListTile(
            leading: const Icon(Icons.person_outline),
            title: const Text('Mi Perfil'),
            selected: _selectedIndex == 3,
            onTap: () {
              Navigator.pushReplacementNamed(context, '/profile');
            },
          ),
          ListTile(
            leading: Icon(_isOperator ? Icons.local_shipping_outlined : Icons.history),
            title: Text(_isOperator ? 'Mis Rutas' : 'Historial'),
            selected: _selectedIndex == 4,
            onTap: () {
              Navigator.pushReplacementNamed(
                context,
                _isOperator ? '/my-route' : '/historial',
              );
            },
          ),
          ListTile(
            leading: const Icon(Icons.privacy_tip_outlined),
            title: const Text('Política de Privacidad'),
            onTap: () {
              Navigator.pushNamed(context, '/privacy-policy');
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
