import 'package:flutter/material.dart';
import '../../../domain/entities/route.dart';
import '../../../domain/entities/user.dart';
import '../../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import '../shared/date_filter.dart';
import '../shared/route_card.dart';
import '../widgets/error_widget.dart';
import '../widgets/loading_widget.dart';
import '../widgets/custom_tab_selector.dart';
import '../map/routes_map.dart';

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
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        elevation: 0,
        foregroundColor: Colors.white,
        title: Row(
          children: [
            const Icon(Icons.local_shipping_outlined, color: Colors.white, size: 24),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Rutas de recolección',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
                ),
                Text(
                  'Municipalidad de San Sebastián',
                  style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.6)),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh, color: Colors.white)),
          if (_currentUser == null)
            IconButton(
              onPressed: () async {
                await Navigator.pushNamed(context, '/login');
                _load();
              },
              icon: const Icon(Icons.login_rounded, color: Colors.white),
              tooltip: 'Iniciar sesión',
            )
          else ...[
            if (_currentUser!.role == UserRole.operator)
              IconButton(
                onPressed: () => Navigator.pushNamed(context, '/my-route'),
                icon: const Icon(Icons.dashboard_outlined, color: Colors.white),
                tooltip: 'Mi ruta',
              ),
            Text(
              _currentUser!.name.split(' ')[0],
              style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.bold),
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
                itemBuilder: (_, i) => RouteCard(route: routes[i]),
              ),
            ),
    );
  }

  Widget _buildMapTab(List<RouteEntity> routes) {
    if (_loading) return const LoadingWidget();
    return RoutesMap(routes: routes);
  }
}