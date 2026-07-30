import 'dart:async';
import 'package:flutter/material.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/user.dart';
import '../../domain/entities/zone.dart';
import '../../infrastructure/auth/token_storage.dart';
import '../../infrastructure/http/api_client.dart';
import '../../infrastructure/service_locator.dart';
import '../../main.dart';
import '../shared/app_colors.dart';
import '../widgets/app_drawer.dart';
import '../widgets/notification_bell.dart';
import '../widgets/notification_overlay.dart';
import 'route_detail_screen.dart';

class OperatorDashboardScreen extends StatefulWidget {
  const OperatorDashboardScreen({super.key});

  @override
  State<OperatorDashboardScreen> createState() => _OperatorDashboardScreenState();
}

class _OperatorDashboardScreenState extends State<OperatorDashboardScreen>
    with SingleTickerProviderStateMixin, RouteAware {
  User? _user;
  Zone? _userZone;
  List<RouteEntity> _todayRoutes = [];
  List<RouteEntity> _history = [];
  List<RouteEntity> _upcoming = [];
  bool _loading = true;
  String? _error;
  bool _wsInitialized = false;
  DateTime? _lastBackPress;

  late AnimationController _shimmerCtrl;
  late Animation<double> _shimmerAnim;
  StreamSubscription? _notificationSub;
  StreamSubscription? _routeStatusSub;

  @override
  void initState() {
    super.initState();
    _shimmerCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);
    _shimmerAnim = Tween<double>(begin: 0.25, end: 0.65).animate(_shimmerCtrl);
    _listenWebSocket();
    _loadDashboard();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    routeObserver.subscribe(this, ModalRoute.of(context)!);
  }

  @override
  void didPopNext() {
    _loadDashboard();
  }

  @override
  void dispose() {
    routeObserver.unsubscribe(this);
    _notificationSub?.cancel();
    _routeStatusSub?.cancel();
    _shimmerCtrl.dispose();
    super.dispose();
  }

  // ── CARGA DE DATOS ───────────────────────────────────────────────────────────

  Future<void> _loadDashboard() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final user = await ServiceLocator.getSavedUser();
      if (user == null) throw Exception('Sesión no encontrada');

      Zone? matchedZone;
      if (user.zone != null) {
        final zones = await ServiceLocator.getZones();
        final zoneNum = int.tryParse(
          user.zone!.replaceAll(RegExp(r'[^0-9]'), ''),
        );
        if (zoneNum != null) {
          matchedZone = zones.where((z) => z.number == zoneNum).firstOrNull;
        }
      }

      final todayRoutes = await ServiceLocator.routeRepo.findMyRoutesToday();
      final history = await ServiceLocator.routeRepo.findMyHistory();

      List<RouteEntity> upcoming = [];
      if (todayRoutes.isEmpty) {
        upcoming = await ServiceLocator.routeRepo.findMyUpcoming();
      }

      if (mounted) {
        setState(() {
          _user = user;
          _userZone = matchedZone;
          _todayRoutes = todayRoutes;
          _history = history;
          _upcoming = upcoming;
          _loading = false;
        });
      }

      _connectWs();
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString().replaceFirst('Exception: ', '');
          _loading = false;
        });
      }
    }
  }

  Future<void> _connectWs() async {
    if (_wsInitialized) return;
    _wsInitialized = true;
    final token = await TokenStorage().getToken();
    if (token == null) return;
    ServiceLocator.wsService.connect(baseUrl, token);
  }

  void _listenWebSocket() {
    _notificationSub = ServiceLocator.wsService.notificationStream.listen((n) {
      if (n.type != null && n.type!.startsWith('route_')) {
        _loadDashboard();
      }
    });
  }

  // ── UTILIDADES ───────────────────────────────────────────────────────────────

  String _shiftLabel(Shift shift) {
    switch (shift) {
      case Shift.morning:
        return 'Mañana';
      case Shift.afternoon:
        return 'Tarde';
      case Shift.night:
        return 'Noche';
    }
  }

  String _formatDateTime(String? iso) {
    if (iso == null || iso.length < 16) return '';
    try {
      final dt = DateTime.parse(iso);
      final h = dt.hour.toString().padLeft(2, '0');
      final m = dt.minute.toString().padLeft(2, '0');
      return '$h:$m';
    } catch (_) {
      return iso;
    }
  }

  Future<void> _handleBackPress(BuildContext context) async {
    final now = DateTime.now();
    if (_lastBackPress != null && now.difference(_lastBackPress!).inSeconds < 2) {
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
        await fcmService?.unsubscribeFromZoneTopic(_user?.zone);
        await ServiceLocator.logout();
        if (context.mounted) {
          Navigator.pushNamedAndRemoveUntil(context, '/home', (r) => false);
        }
      }
      _lastBackPress = null;
    } else {
      _lastBackPress = now;
    }
  }

  // ── SHIMMER ──────────────────────────────────────────────────────────────────

  Widget _shimmerBox(double w, double h, [double r = 12]) {
    return AnimatedBuilder(
      animation: _shimmerAnim,
      builder: (_, __) => Container(
        width: w,
        height: h,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(r),
          color: Colors.grey.withOpacity(_shimmerAnim.value),
        ),
      ),
    );
  }

  Widget _buildSkeleton() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          _shimmerBox(double.infinity, 130, 16),
          const SizedBox(height: 16),
          _shimmerBox(double.infinity, 140, 16),
          const SizedBox(height: 16),
          _shimmerBox(double.infinity, 120, 16),
          const SizedBox(height: 16),
          _shimmerBox(double.infinity, 160, 16),
        ],
      ),
    );
  }

  // ── ERROR ────────────────────────────────────────────────────────────────────

  Widget _buildError() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.cloud_off_rounded, size: 64, color: Colors.red),
            const SizedBox(height: 16),
            Text(
              _error!,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 15, color: Colors.red),
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: _loadDashboard,
              icon: const Icon(Icons.refresh),
              label: const Text('Reintentar'),
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.verdePrimario,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── SECCIONES DEL DASHBOARD ──────────────────────────────────────────────────

  Widget _buildWelcomeCard() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(16),
          gradient: const LinearGradient(
            colors: [AppColors.verdePrimario, Color(0xFF2E7D32)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        padding: const EdgeInsets.all(20),
        child: Row(
          children: [
            CircleAvatar(
              radius: 28,
              backgroundColor: Colors.white,
              child: Text(
                _user != null && _user!.name.isNotEmpty
                    ? _user!.name[0].toUpperCase()
                    : '?',
                style: const TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  color: AppColors.verdePrimario,
                ),
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '¡Hola, ${_user?.name.split(' ').first ?? 'Operador'}!',
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 4),
                  if (_userZone != null) ...[
                    Row(
                      children: [
                        const Icon(Icons.map_rounded,
                            size: 16, color: Colors.white70),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            _userZone!.name,
                            style: const TextStyle(
                              fontSize: 14,
                              color: Colors.white70,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        const Icon(Icons.schedule_rounded,
                            size: 16, color: Colors.white70),
                        const SizedBox(width: 4),
                        Text(
                          'Turno: ${_shiftLabel(_userZone!.shift)}',
                          style: const TextStyle(
                            fontSize: 14,
                            color: Colors.white70,
                          ),
                        ),
                      ],
                    ),
                  ] else if (_user?.zone != null) ...[
                    Text(
                      'Zona ${_user!.zone}',
                      style: const TextStyle(
                        fontSize: 14,
                        color: Colors.white70,
                      ),
                    ),
                  ] else
                    const Text(
                      'Sin zona asignada',
                      style: TextStyle(fontSize: 14, color: Colors.white60),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildProgressCard() {
    final assigned = _todayRoutes.length;
    final completed = _todayRoutes.where((r) => r.status == RouteStatus.completed).length;
    final pending = _todayRoutes.where((r) => r.status == RouteStatus.pending).length;
    final inProgress = _todayRoutes.where((r) => r.status == RouteStatus.inProgress).length;
    final progress = assigned > 0 ? completed / assigned : 0.0;

    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppColors.verdePrimario.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.assessment_rounded,
                    color: AppColors.verdePrimario,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                const Text(
                  'Progreso de jornada',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 16),
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: LinearProgressIndicator(
                value: progress,
                minHeight: 12,
                backgroundColor: Colors.grey.shade200,
                valueColor: const AlwaysStoppedAnimation(AppColors.verdePrimario),
              ),
            ),
            const SizedBox(height: 6),
            Text(
              '${(progress * 100).toInt()}% completado',
              style: TextStyle(fontSize: 12, color: Colors.grey.shade500),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                _statPill('Asignadas', assigned, AppColors.azulPendiente),
                const SizedBox(width: 8),
                _statPill('En curso', inProgress, Colors.orange),
                const SizedBox(width: 8),
                _statPill('Completadas', completed, Colors.green),
                const SizedBox(width: 8),
                _statPill('Pendientes', pending, Colors.grey),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _statPill(String label, int count, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: color.withOpacity(0.25)),
        ),
        child: Column(
          children: [
            Text(
              count.toString(),
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                fontSize: 10,
                color: color.withOpacity(0.8),
              ),
              textAlign: TextAlign.center,
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActiveRouteCard() {
    final activeRoute = _todayRoutes.where((r) => r.status == RouteStatus.inProgress).firstOrNull;
    final nextRoute = _todayRoutes
        .where((r) => r.status == RouteStatus.pending)
        .toList()
      ..sort((a, b) => a.scheduledTime.compareTo(b.scheduledTime));
    final next = nextRoute.isNotEmpty ? nextRoute.first : null;

    final route = activeRoute ?? next;
    if (route == null) return const SizedBox.shrink();

    final isActive = activeRoute != null;

    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: (isActive ? Colors.orange : AppColors.azulPendiente).withOpacity(0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(
                    isActive ? Icons.route_rounded : Icons.schedule_rounded,
                    color: isActive ? Colors.orange : AppColors.azulPendiente,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    isActive ? 'Ruta activa' : 'Próxima ruta',
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                  ),
                ),
                if (isActive)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.verdeIniciado,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.engineering, size: 14, color: AppColors.verdePrimario),
                        SizedBox(width: 4),
                        Text(
                          'EN VIVO',
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: AppColors.verdePrimario,
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 14),
            Text(
              route.name,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Colors.black87,
              ),
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(Icons.access_time_rounded, size: 15, color: Colors.grey.shade600),
                const SizedBox(width: 6),
                Text(
                  '${route.scheduledDate}  •  ${route.scheduledTime}',
                  style: const TextStyle(fontSize: 13, color: Colors.black54),
                ),
              ],
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: () async {
                  await Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => RouteDetailScreen(routeId: route.id),
                    ),
                  );
                  _loadDashboard();
                },
                icon: Icon(
                  isActive ? Icons.navigation_rounded : Icons.visibility_outlined,
                  size: 18,
                ),
                label: Text(isActive ? 'Ir a navegación' : 'Ver detalles'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: isActive ? AppColors.verdePrimario : AppColors.azulPendiente,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHistoryCard() {
    if (_history.isEmpty) return const SizedBox.shrink();

    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: Colors.green.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.history_rounded,
                    color: Colors.green,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                const Text(
                  'Últimas rutas completadas',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 14),
            ..._history.take(5).map((route) => _buildHistoryItem(route)),
          ],
        ),
      ),
    );
  }

  Widget _buildHistoryItem(RouteEntity route) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: AppColors.verdeIniciado.withOpacity(0.5),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Icon(
              Icons.check_circle_outline,
              size: 18,
              color: AppColors.verdePrimario,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  route.name,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${_formatDateTime(route.updatedAt)}',
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.grey.shade500,
                  ),
                ),
              ],
            ),
          ),
          if (route.scheduledDate.isNotEmpty)
            Text(
              route.scheduledDate,
              style: TextStyle(
                fontSize: 11,
                color: Colors.grey.shade400,
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildUpcomingCard() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: AppColors.azulPendiente.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.calendar_month_rounded,
                    color: AppColors.azulPendiente,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                const Text(
                  'Próximas rutas',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              'No tienes rutas para hoy. Estas son tus próximas rutas asignadas:',
              style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 14),
            ..._upcoming.take(5).map((route) => _buildUpcomingItem(route)),
          ],
        ),
      ),
    );
  }

  Widget _buildUpcomingItem(RouteEntity route) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: InkWell(
        borderRadius: BorderRadius.circular(10),
        onTap: () async {
          await Navigator.push(
            context,
            MaterialPageRoute(
              builder: (_) => RouteDetailScreen(routeId: route.id),
            ),
          );
        },
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: Colors.grey.shade50,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: AppColors.celestePendiente,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(
                  Icons.schedule_rounded,
                  size: 18,
                  color: AppColors.azulPendiente,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      route.name,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${route.scheduledDate}  •  ${route.scheduledTime}',
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade500,
                      ),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right, size: 18, color: Colors.grey),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          children: [
            Icon(Icons.event_busy_rounded, size: 56, color: Colors.grey.shade300),
            const SizedBox(height: 16),
            const Text(
              'Aún no hay recorridos programados para hoy',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 15,
                color: Colors.black54,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Cuando el administrador asigne rutas, aparecerán aquí.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13,
                color: Colors.grey.shade500,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── BUILD ────────────────────────────────────────────────────────────────────

  Widget _buildContent() {
    return RefreshIndicator(
      onRefresh: _loadDashboard,
      color: AppColors.verdePrimario,
      child: _loading
          ? _buildSkeleton()
          : _error != null
              ? _buildError()
              : SingleChildScrollView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      _buildWelcomeCard(),
                      const SizedBox(height: 16),
                      if (_todayRoutes.isNotEmpty) ...[
                        _buildProgressCard(),
                        const SizedBox(height: 16),
                        _buildActiveRouteCard(),
                        const SizedBox(height: 16),
                        _buildHistoryCard(),
                      ] else ...[
                        if (_upcoming.isNotEmpty) _buildUpcomingCard() else _buildEmptyState(),
                      ],
                      const SizedBox(height: 24),
                    ],
                  ),
                ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        _handleBackPress(context);
      },
      child: Scaffold(
        backgroundColor: AppColors.fondoPantalla,
        appBar: AppBar(
          backgroundColor: AppColors.verdePrimario,
          foregroundColor: Colors.white,
          title: const Text('Mi Jornada'),
          actions: [
            NotificationBell(
              wsService: ServiceLocator.wsService,
              userId: _user?.id ?? '',
            ),
          ],
        ),
        drawer: AppDrawer(user: _user, currentRoute: '/operator-dashboard'),
        body: NotificationOverlay(
          wsService: ServiceLocator.wsService,
          child: _buildContent(),
        ),
      ),
    );
  }
}
