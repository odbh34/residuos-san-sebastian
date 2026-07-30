import 'dart:async';
import 'package:flutter/material.dart';
import '../../domain/entities/report.dart';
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

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with SingleTickerProviderStateMixin, RouteAware {
  User? _user;
  Zone? _userZone;
  RouteEntity? _todayRoute;
  ReportEntity? _latestReport;
  int _pendienteCount = 0;
  int _enProcesoCount = 0;
  int _resueltoCount = 0;
  bool _loading = true;
  String? _error;
  bool _wsInitialized = false;
  DateTime? _lastBackPress;

  late AnimationController _shimmerCtrl;
  late Animation<double> _shimmerAnim;
  StreamSubscription? _notificationSub;

  @override
  void initState() {
    super.initState();
    _shimmerCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);
    _shimmerAnim = Tween<double>(begin: 0.25, end: 0.65).animate(_shimmerCtrl);
    _listenNotifications();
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

      RouteEntity? todayRoute;
      if (matchedZone != null) {
        final now = DateTime.now();
        final dateStr =
            '${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
        final routes = await ServiceLocator.routeRepo.findByZone(
          matchedZone.id,
          date: dateStr,
        );

        final inProgress = routes
            .where((r) => r.status == RouteStatus.inProgress).toList();
        if (inProgress.isNotEmpty) {
          todayRoute = inProgress.first;
        } else {
          final pending = routes
              .where((r) => r.status == RouteStatus.pending).toList()
            ..sort((a, b) => a.scheduledTime.compareTo(b.scheduledTime));
          todayRoute = pending.isNotEmpty ? pending.first : null;
        }

        if (todayRoute == null) {
          final allRoutes =
              await ServiceLocator.routeRepo.findByZone(matchedZone.id);
          allRoutes.sort((a, b) {
            final dateCmp = a.scheduledDate.compareTo(b.scheduledDate);
            if (dateCmp != 0) return dateCmp;
            return a.scheduledTime.compareTo(b.scheduledTime);
          });
          final next = allRoutes
              .where((r) => r.status == RouteStatus.pending)
              .firstOrNull;
          if (next != null) todayRoute = next;
        }
      }

      final reports = await ServiceLocator.reportRepo.getMyReports();
      int p = 0, e = 0, r = 0;
      for (final rep in reports) {
        switch (rep.status) {
          case 'pendiente':
            p++;
            break;
          case 'en_proceso':
            e++;
            break;
          case 'resuelto':
            r++;
            break;
        }
      }

      if (mounted) {
        setState(() {
          _user = user;
          _userZone = matchedZone;
          _todayRoute = todayRoute;
          _latestReport = reports.isNotEmpty ? reports.first : null;
          _pendienteCount = p;
          _enProcesoCount = e;
          _resueltoCount = r;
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

  void _listenNotifications() {
    _notificationSub = ServiceLocator.wsService.notificationStream.listen((n) {
      if (n.type == 'report_status_changed') {
        _loadReportsOnly();
      }
    });
  }

  Future<void> _loadReportsOnly() async {
    try {
      final reports = await ServiceLocator.reportRepo.getMyReports();
      if (!mounted) return;
      int p = 0, e = 0, r = 0;
      for (final rep in reports) {
        switch (rep.status) {
          case 'pendiente':
            p++;
            break;
          case 'en_proceso':
            e++;
            break;
          case 'resuelto':
            r++;
            break;
        }
      }
      setState(() {
        _latestReport = reports.isNotEmpty ? reports.first : null;
        _pendienteCount = p;
        _enProcesoCount = e;
        _resueltoCount = r;
      });
    } catch (_) {}
  }

  // ── UTILIDADES ───────────────────────────────────────────────────────────────

  DateTime? _parseTime(String dateStr, String timeStr) {
    try {
      final d = DateTime.parse(dateStr);
      final parts = timeStr.split(':');
      return DateTime(
        d.year, d.month, d.day,
        int.parse(parts[0]),
        parts.length > 1 ? int.parse(parts[1]) : 0,
      );
    } catch (_) {
      return null;
    }
  }

  String _timeRemainingText(DateTime target) {
    final diff = target.difference(DateTime.now());
    if (diff.isNegative) {
      final elapsed = -diff;
      if (elapsed.inMinutes < 60) return 'Hace ${elapsed.inMinutes} min';
      return 'Hace ${elapsed.inHours}h';
    }
    if (diff.inHours > 0) {
      final h = diff.inHours;
      final m = diff.inMinutes % 60;
      return 'En $h${m > 0 ? 'h $m' : 'h'}';
    }
    return 'En ${diff.inMinutes} min';
  }

  String _statusLabel(String s) {
    switch (s) {
      case 'pendiente':
        return 'Recibido';
      case 'en_proceso':
        return 'En atención';
      case 'resuelto':
        return 'Resuelto';
      default:
        return s;
    }
  }

  Color _statusColor(String s) {
    switch (s) {
      case 'pendiente':
        return Colors.orange;
      case 'en_proceso':
        return const Color(0xFF0369A1);
      case 'resuelto':
        return Colors.green;
      default:
        return Colors.grey;
    }
  }

  String _routeStatusIcon(RouteStatus s) {
    switch (s) {
      case RouteStatus.pending:
        return '\u{1F552}';
      case RouteStatus.inProgress:
        return '\u{1F6A8}';
      case RouteStatus.completed:
        return '\u{2705}';
    }
  }

  Color _routeStatusBg(RouteStatus s) {
    switch (s) {
      case RouteStatus.inProgress:
        return AppColors.verdeIniciado;
      case RouteStatus.completed:
        return AppColors.rojoFinalizado;
      case RouteStatus.pending:
        return AppColors.celestePendiente;
    }
  }

  Color _routeStatusFg(RouteStatus s) {
    switch (s) {
      case RouteStatus.inProgress:
        return AppColors.verdePrimario;
      case RouteStatus.completed:
        return AppColors.rojoAccion;
      case RouteStatus.pending:
        return AppColors.azulPendiente;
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
          _shimmerBox(double.infinity, 130, 16),
          const SizedBox(height: 16),
          _shimmerBox(double.infinity, 100, 16),
          const SizedBox(height: 16),
          _shimmerBox(double.infinity, 90, 16),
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

  // ── SIN ZONA ─────────────────────────────────────────────────────────────────

  Widget _buildNoZone() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.map_outlined, size: 64, color: Colors.grey.shade400),
            const SizedBox(height: 16),
            Text(
              'Aún no has seleccionado una zona de recolección',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 15, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: () => Navigator.pushNamed(context, '/profile'),
              icon: const Icon(Icons.person_outline),
              label: const Text('Ir a Mi Perfil'),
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
                    '¡Hola, ${_user?.name.split(' ').first ?? 'Ciudadano'}!',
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
                            '${_userZone!.name}',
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
                        const Icon(Icons.location_on_outlined,
                            size: 16, color: Colors.white70),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            _userZone!.neighborhoods.join(', '),
                            style: const TextStyle(
                              fontSize: 13,
                              color: Colors.white60,
                            ),
                            overflow: TextOverflow.ellipsis,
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

  Widget _buildCollectionCard() {
    final hasRoute = _todayRoute != null;
    final hasZone = _userZone != null;

    String? timeRemaining;
    if (hasRoute && _todayRoute!.status == RouteStatus.pending) {
      final dt = _parseTime(_todayRoute!.scheduledDate, _todayRoute!.scheduledTime);
      if (dt != null && dt.isAfter(DateTime.now())) {
        timeRemaining = _timeRemainingText(dt);
      }
    }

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
                    Icons.delete_outline_rounded,
                    color: AppColors.verdePrimario,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                const Text(
                  'Próxima recolección',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const Spacer(),
                if (hasRoute && _todayRoute!.status == RouteStatus.inProgress)
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: AppColors.verdeIniciado,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.engineering,
                            size: 14, color: AppColors.verdePrimario),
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
            const SizedBox(height: 16),
            if (hasZone) ...[
              Row(
                children: [
                  Icon(Icons.calendar_today_outlined,
                      size: 16, color: Colors.grey.shade600),
                  const SizedBox(width: 8),
                  Text(
                    _userZone!.collectionDays,
                    style: const TextStyle(fontSize: 14),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Icon(Icons.access_time_rounded,
                      size: 16, color: Colors.grey.shade600),
                  const SizedBox(width: 8),
                  Text(
                    _userZone!.collectionTime,
                    style: const TextStyle(fontSize: 14),
                  ),
                ],
              ),
              const SizedBox(height: 14),
            ],
            if (hasRoute) ...[
              Row(
                children: [
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: _routeStatusBg(_todayRoute!.status),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '${_routeStatusIcon(_todayRoute!.status)} ${_todayRoute!.statusLabel.toUpperCase()}',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 13,
                        color: _routeStatusFg(_todayRoute!.status),
                      ),
                    ),
                  ),
                  if (timeRemaining != null) ...[
                    const SizedBox(width: 12),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: Colors.amber.withOpacity(0.15),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.timer_outlined,
                              size: 14, color: Colors.amber),
                          const SizedBox(width: 4),
                          Text(
                            timeRemaining,
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.bold,
                              color: Colors.amber,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
              const SizedBox(height: 6),
              Text(
                '${_todayRoute!.scheduledDate} a las ${_todayRoute!.scheduledTime}',
                style: TextStyle(fontSize: 12, color: Colors.grey.shade500),
              ),
            ] else if (hasZone) ...[
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: Colors.amber.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.info_outline, size: 16, color: Colors.amber),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'No hay rutas programadas para hoy en tu zona',
                        style: TextStyle(fontSize: 13, color: Colors.amber),
                      ),
                    ),
                  ],
                ),
              ),
            ] else
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  color: Colors.grey.shade100,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.info_outline, size: 16, color: Colors.grey),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Selecciona una zona en tu perfil para ver horarios',
                        style: TextStyle(fontSize: 13, color: Colors.grey),
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildReportsCard() {
    final total = _pendienteCount + _enProcesoCount + _resueltoCount;
    final hasReports = total > 0;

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
                    Icons.assignment_outlined,
                    color: AppColors.verdePrimario,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                const Text(
                  'Mis Reportes',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 16),
            if (hasReports)
              Row(
                children: [
                  _statPill('Recibidos', _pendienteCount, Colors.orange),
                  const SizedBox(width: 8),
                  _statPill('En atención', _enProcesoCount,
                      const Color(0xFF0369A1)),
                  const SizedBox(width: 8),
                  _statPill('Resueltos', _resueltoCount, Colors.green),
                ],
              )
            else
              Container(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: Row(
                  children: [
                    Icon(Icons.inbox_outlined,
                        size: 20, color: Colors.grey.shade400),
                    const SizedBox(width: 8),
                    Text(
                      'Aún no has realizado reportes',
                      style:
                          TextStyle(fontSize: 14, color: Colors.grey.shade500),
                    ),
                  ],
                ),
              ),
            if (_latestReport != null) ...[
              const SizedBox(height: 14),
              Material(
                color: Colors.grey.shade50,
                borderRadius: BorderRadius.circular(10),
                child: InkWell(
                  borderRadius: BorderRadius.circular(10),
                  onTap: () => Navigator.pushNamed(
                    context,
                    '/report-detail',
                    arguments: _latestReport,
                  ),
                  child: Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: Colors.grey.shade200),
                    ),
                    child: Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: Image.network(
                            _latestReport!.photoUrl,
                            width: 48,
                            height: 48,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) => Container(
                              width: 48,
                              height: 48,
                              color: Colors.grey.shade200,
                              child: const Icon(Icons.image_not_supported,
                                  size: 20, color: Colors.grey),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Último reporte',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey.shade600,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: _statusColor(_latestReport!.status)
                                      .withOpacity(0.15),
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  _statusLabel(_latestReport!.status),
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color:
                                        _statusColor(_latestReport!.status),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(Icons.arrow_forward_ios,
                            size: 14, color: Colors.grey),
                      ],
                    ),
                  ),
                ),
              ),
            ],
            if (hasReports) ...[
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: TextButton.icon(
                  onPressed: () =>
                      Navigator.pushNamed(context, '/historial'),
                  icon: const Icon(Icons.history, size: 18),
                  label: const Text('Ver historial'),
                  style: TextButton.styleFrom(
                    foregroundColor: AppColors.verdePrimario,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _statPill(String label, int count, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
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
                fontSize: 22,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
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

  Widget _buildQuickActions() {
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
                    Icons.flash_on_rounded,
                    color: AppColors.verdePrimario,
                    size: 22,
                  ),
                ),
                const SizedBox(width: 12),
                const Text(
                  'Acceso rápido',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: _actionButton(
                    icon: Icons.add_alert_outlined,
                    label: 'Nuevo Reporte',
                    color: AppColors.verdePrimario,
                    onTap: () => Navigator.pushNamed(context, '/report'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _actionButton(
                    icon: Icons.map_outlined,
                    label: 'Mapa de Rutas',
                    color: const Color(0xFF0369A1),
                    onTap: () => Navigator.pushNamed(context, '/'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: _actionButton(
                    icon: Icons.person_outline,
                    label: 'Mi Perfil',
                    color: Colors.orange.shade700,
                    onTap: () => Navigator.pushNamed(context, '/profile'),
                  ),
                ),
                const SizedBox(width: 12),
                const Expanded(child: SizedBox()),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _actionButton({
    required IconData icon,
    required String label,
    required Color color,
    required VoidCallback onTap,
  }) {
    return Material(
      color: color.withOpacity(0.08),
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 8),
          child: Column(
            children: [
              Icon(icon, color: color, size: 28),
              const SizedBox(height: 6),
              Text(
                label,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: color,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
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
              : (_userZone == null && _user?.zone == null)
                  ? _buildNoZone()
                  : SingleChildScrollView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: const EdgeInsets.all(16),
                      child: Column(
                          children: [
                            InkWell(
                              onTap: () {
                                if (_userZone != null) {
                                  Navigator.pushNamed(
                                    context,
                                    '/my-zone',
                                    arguments: _userZone!.id,
                                  );
                                }
                              },
                              borderRadius: BorderRadius.circular(16),
                              child: _buildWelcomeCard(),
                            ),
                            const SizedBox(height: 16),
                          _buildCollectionCard(),
                          const SizedBox(height: 16),
                          _buildReportsCard(),
                          const SizedBox(height: 16),
                          _buildQuickActions(),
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
          title: const Text('Dashboard'),
          actions: [
            NotificationBell(
              wsService: ServiceLocator.wsService,
              userId: _user?.id ?? '',
            ),
          ],
        ),
        drawer: AppDrawer(user: _user, currentRoute: '/dashboard'),
        body: NotificationOverlay(
          wsService: ServiceLocator.wsService,
          child: _buildContent(),
        ),
      ),
    );
  }
}
