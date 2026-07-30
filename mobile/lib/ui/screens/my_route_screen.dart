import 'package:flutter/material.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/user.dart';
import '../../infrastructure/service_locator.dart';
import '../../infrastructure/http/api_client.dart';
import '../../infrastructure/auth/token_storage.dart';
import '../../main.dart';
import '../shared/app_colors.dart';
import '../shared/date_filter.dart';
import '../shared/route_card.dart';
import '../widgets/app_drawer.dart';
import '../widgets/error_widget.dart';
import '../widgets/loading_widget.dart';
import '../widgets/notification_bell.dart';
import '../widgets/notification_overlay.dart';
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
  User? _user;
  bool _wsInitialized = false;
  DateFilter _selectedFilter = DateFilter.today;


  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    try {
      final user = await ServiceLocator.getSavedUser();
      if (mounted && user != null) {
        setState(() => _user = user);
        _connectWebSocket(user.id);
      }
    } catch (_) {}
    await _load();
  }

  Future<void> _connectWebSocket(String userId) async {
    if (_wsInitialized) return;
    _wsInitialized = true;
    final token = await TokenStorage().getToken();
    if (token == null) return;
    ServiceLocator.wsService.connect(baseUrl, token);
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final todayRoutes = await ServiceLocator.routeRepo.findMyRoutesToday();
      final upcoming = await ServiceLocator.routeRepo.findMyUpcoming();
      if (mounted) {
        final all = <RouteEntity>[...todayRoutes];
        for (final r in upcoming) {
          if (!all.any((x) => x.id == r.id)) all.add(r);
        }
        setState(() => _routes = all);
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _logout() async {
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
    if (confirmed == true && mounted) {
      ServiceLocator.wsService.disconnect();
      _wsInitialized = false;
      await fcmService?.unsubscribeFromZoneTopic(_user?.zone);
      await ServiceLocator.logout();
      if (mounted) Navigator.pushNamedAndRemoveUntil(context, '/home', (r) => false);
    }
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
      drawer: AppDrawer(user: _user, currentRoute: '/my-route'),
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        elevation: 0,
        foregroundColor: Colors.white,
        title: Row(
          children: [
            const Icon(Icons.local_shipping_outlined, color: Colors.white, size: 24),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Gestión de Rutas',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white),
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    (_user?.name ?? '').isEmpty ? 'Operador' : _user!.name,
                    style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.7)),
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ],
        ),
        actions: [
          NotificationBell(
            wsService: ServiceLocator.wsService,
            userId: _user?.id ?? '',
          ),
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh, color: Colors.white)),
          IconButton(onPressed: _logout, icon: const Icon(Icons.logout, color: Colors.white)),
        ],
      ),
      body: NotificationOverlay(
        wsService: ServiceLocator.wsService,
        child: Column(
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
                              ? Center(
                                  child: Text(
                                    _selectedFilter == DateFilter.today
                                        ? 'No tienes rutas para hoy'
                                        : _selectedFilter == DateFilter.thisWeek
                                            ? 'No tienes rutas para esta semana'
                                            : 'No tienes rutas para este mes',
                                    style: const TextStyle(color: Colors.grey),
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
      ),
    );
  }
}
