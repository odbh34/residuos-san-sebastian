import 'package:flutter/material.dart';
import '../../../domain/entities/route.dart';
import '../../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import '../shared/date_filter.dart';
import '../shared/route_card.dart';
import '../widgets/error_widget.dart';
import '../widgets/loading_widget.dart';
import 'route_detail_screen.dart';

class MyRouteScreen extends StatefulWidget {
  const MyRouteScreen({super.key});

  @override
  State<MyRouteScreen> createState() => _MyRouteScreenState();
}

class _MyRouteScreenState extends State<MyRouteScreen> {
  List<RouteEntity> _routes = [];
  bool _loading = true;
  String? _error;
  String _userName = '';
  DateFilter _selectedFilter = DateFilter.today;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    try {
      final user = await ServiceLocator.getSavedUser();
      if (mounted) setState(() => _userName = user?.name ?? 'Operador');
    } catch (_) {}
    await _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final allRoutes = await ServiceLocator.getRoutes();
      final currentUser = await ServiceLocator.getSavedUser();
      if (mounted) {
        setState(() {
          _routes = currentUser == null
              ? []
              : allRoutes.where((r) => r.operatorId == currentUser.id).toList();
        });
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _logout() async {
    await ServiceLocator.logout();
    if (mounted) Navigator.pushNamedAndRemoveUntil(context, '/', (r) => false);
  }

  List<RouteEntity> get _filteredRoutes =>
      _routes.where((r) => matchesDateFilter(r.scheduledDate, _selectedFilter)).toList();

  void _navigateToDetails(RouteEntity route) async {
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => RouteDetailScreen(routeId: route.id)),
    );
    _load();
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
        automaticallyImplyLeading: false,
        title: Row(
          children: [
            const Icon(Icons.local_shipping_outlined, color: Colors.white, size: 24),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Gestión de Rutas',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white),
                ),
                Text(
                  _userName.isEmpty ? 'Operador' : _userName,
                  style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.7)),
                ),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh, color: Colors.white)),
          IconButton(onPressed: _logout, icon: const Icon(Icons.logout, color: Colors.white)),
        ],
      ),
      body: Column(
        children: [
          const SizedBox(height: 12),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: DateFilterChips(
              selectedFilter: _selectedFilter,
              onFilterChanged: (f) => setState(() => _selectedFilter = f),
            ),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: _loading
                ? const LoadingWidget()
                : _error != null
                    ? CustomErrorWidget(message: _error!, onRetry: _load)
                    : Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        child: filteredList.isEmpty
                            ? const Center(
                                child: Text(
                                  'No tienes rutas para el día de hoy',
                                  style: TextStyle(color: Colors.grey),
                                ),
                              )
                            : RefreshIndicator(
                                onRefresh: _load,
                                color: AppColors.verdePrimario,
                                child: ListView.builder(
                                  padding: const EdgeInsets.only(bottom: 80),
                                  itemCount: filteredList.length,
                                  itemBuilder: (_, i) => RouteCard(
                                    route: filteredList[i],
                                    onTap: () => _navigateToDetails(filteredList[i]),
                                  ),
                                ),
                              ),
                      ),
          ),
        ],
      ),
    );
  }
}