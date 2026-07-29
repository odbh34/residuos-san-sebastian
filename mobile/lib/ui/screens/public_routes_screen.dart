import 'package:flutter/material.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/user.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import '../shared/date_filter.dart';
import '../shared/route_card.dart';
import '../widgets/error_widget.dart';
import '../widgets/loading_widget.dart';
import '../widgets/custom_tab_selector.dart';
import '../widgets/app_drawer.dart';
import '../map/routes_map.dart';

/// Pantalla pública de horarios de rutas de recolección.
///
/// Muestra las rutas programadas en vista de lista o mapa, con filtros
/// por fecha (hoy / esta semana / este mes).
///
/// Cuando el usuario está autenticado, muestra el [AppDrawer] con el
/// menú hamburguesa y el botón de cerrar sesión. Cuando no, muestra
/// un botón de iniciar sesión.
class PublicRoutesScreen extends StatefulWidget {
  const PublicRoutesScreen({super.key});

  @override
  State<PublicRoutesScreen> createState() => _PublicRoutesScreenState();
}

class _PublicRoutesScreenState extends State<PublicRoutesScreen> {
  List<RouteEntity> _routes = [];
  bool _loading = true;
  String? _error;
  DateFilter _selectedFilter = DateFilter.today;
  final PageController _pageController = PageController();
  int _currentViewIndex = 0;
  User? _currentUser;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final routes = await ServiceLocator.getRoutes();
      if (mounted) setState(() => _routes = routes);

      final user = await ServiceLocator.getSavedUser();
      if (mounted) setState(() => _currentUser = user);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _logout() async {
    await ServiceLocator.logout();
    await _load();
  }

  List<RouteEntity> get _filteredRoutes =>
      _routes.where((r) => matchesDateFilter(r.scheduledDate, _selectedFilter)).toList();

  void _onViewChanged(int index) {
    setState(() => _currentViewIndex = index);
    _pageController.animateToPage(
      index,
      duration: const Duration(milliseconds: 300),
      curve: Curves.easeInOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    final filteredList = _filteredRoutes;

    return Scaffold(
      backgroundColor: AppColors.fondoPantalla,
      // Drawer solo visible para usuarios autenticados
      drawer: _currentUser != null
          ? AppDrawer(user: _currentUser, currentRoute: '/')
          : null,
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        elevation: 0,
        foregroundColor: Colors.white,
        leading: _currentUser == null
            ? IconButton(
                icon: const Icon(Icons.arrow_back, color: Colors.white),
                onPressed: () => Navigator.pop(context),
              )
            : null,
        title: const Text('Rutas de recolección'),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh, color: Colors.white)),
          if (_currentUser == null)
            // Usuario anónimo: botón para iniciar sesión
            TextButton.icon(
              onPressed: () async {
                await Navigator.pushNamed(context, '/login');
                _load();
              },
              icon: const Icon(Icons.login_rounded, color: Colors.white, size: 20),
              label: const Text('Iniciar sesión', style: TextStyle(color: Colors.white)),
            )
          else ...[
            // Operador: acceso directo a su ruta asignada
            if (_currentUser!.role == UserRole.operator)
              IconButton(
                onPressed: () => Navigator.pushNamed(context, '/my-route'),
                icon: const Icon(Icons.dashboard_outlined, color: Colors.white),
                tooltip: 'Mi ruta',
              ),
            IconButton(
              onPressed: _logout,
              icon: const Icon(Icons.logout, color: Colors.white),
              tooltip: 'Cerrar sesión',
            ),
          ],
        ],
      ),
      body: Column(
        children: [
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: CustomTabSelector(
              currentTabIndex: _currentViewIndex,
              onTabSelected: _onViewChanged,
              tabs: const ['Lista', 'Mapa'],
              icons: const [Icons.list_alt_rounded, Icons.map_outlined],
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: DateFilterChips(
              selectedFilter: _selectedFilter,
              onFilterChanged: (f) => setState(() => _selectedFilter = f),
            ),
          ),
          const SizedBox(height: 16),
          Expanded(
            child: PageView(
              controller: _pageController,
              onPageChanged: (index) => setState(() => _currentViewIndex = index),
              physics: const ClampingScrollPhysics(),
              children: [
                _buildListTab(filteredList),
                _buildMapTab(filteredList),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildListTab(List<RouteEntity> routes) {
    if (_loading) return const LoadingWidget();
    if (_error != null) {
      return CustomErrorWidget(message: _error!, onRetry: _load);
    }

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: routes.isEmpty
          ? const Center(
              child: Text('No hay rutas para este período', style: TextStyle(color: Colors.grey)),
            )
          : RefreshIndicator(
              onRefresh: _load,
              color: AppColors.verdePrimario,
              child: ListView.builder(
                padding: const EdgeInsets.only(bottom: 80),
                itemCount: routes.length,
                itemBuilder: (_, i) => RouteCard(
                  route: routes[i],
                  onTap: routes[i].zoneId != null
                      ? () => Navigator.pushNamed(
                            context,
                            '/my-zone',
                            arguments: routes[i].zoneId,
                          )
                      : null,
                ),
              ),
            ),
    );
  }

  Widget _buildMapTab(List<RouteEntity> routes) {
    if (_loading) return const LoadingWidget();
    return RoutesMap(routes: routes);
  }
}
