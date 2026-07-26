import 'package:flutter/material.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/http/api_client.dart';
import '../../infrastructure/auth/token_storage.dart';
import '../../infrastructure/route_simulation.dart';
import '../../infrastructure/service_locator.dart';
import '../widgets/route_stops_map.dart';
import '../shared/app_colors.dart';
import '../shared/info_row.dart';
import '../shared/status_badge.dart';
import '../widgets/loading_widget.dart';

class RouteDetailScreen extends StatefulWidget {
  final String routeId;
  const RouteDetailScreen({super.key, required this.routeId});

  @override
  State<RouteDetailScreen> createState() => _RouteDetailScreenState();
}

class _RouteDetailScreenState extends State<RouteDetailScreen> {
  RouteEntity? _route;
  List<RouteStop> _stops = [];
  bool _loading = true;
  bool _actionLoading = false;
  SimulationUpdate? _simUpdate;
  String? _error;

  @override
  void initState() {
    super.initState();
    _simUpdate = RouteSimulation.instance.updateNotifier.value;
    RouteSimulation.instance.updateNotifier.addListener(_onSimUpdate);
    RouteSimulation.instance.statusNotifier.addListener(_onSimStatus);
    _loadDetails();
  }

  void _onSimUpdate() {
    if (mounted) setState(() => _simUpdate = RouteSimulation.instance.updateNotifier.value);
  }

  void _onSimStatus() {
    if (!RouteSimulation.instance.isRunning && mounted) {
      setState(() => _simUpdate = null);
    }
  }

  @override
  void dispose() {
    RouteSimulation.instance.updateNotifier.removeListener(_onSimUpdate);
    RouteSimulation.instance.statusNotifier.removeListener(_onSimStatus);
    super.dispose();
  }

  Future<void> _loadDetails() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final routes = await ServiceLocator.getRoutes();
      final route = routes.firstWhere((r) => r.id == widget.routeId);
      final stops = await ServiceLocator.getRouteStops(route.id);
      if (mounted) setState(() {
        _route = route;
        _stops = stops;
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _startRoute() async {
    if (_route == null) return;

    setState(() => _actionLoading = true);
    try {
      final updated = await ServiceLocator.startRoute(_route!.id);
      if (mounted) setState(() => _route = updated);
      final token = await TokenStorage().getToken();
      RouteSimulation.instance.start(_stops, onSavePosition: (lat, lng) async {
        try {
          await ApiClient().post('/vehicle-locations', {
            'routeId': widget.routeId,
            'latitude': lat,
            'longitude': lng,
          }, token: token);
        } catch (_) {}
      });
    } catch (e) {
      _showSnack(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _actionLoading = false);
    }
  }

  Future<void> _finishRoute() async {
    if (_route == null) return;
    RouteSimulation.instance.stop();
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Finalizar ruta', style: TextStyle(fontWeight: FontWeight.bold)),
        content: const Text('¿Confirmas que completaste la recolección de esta ruta?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancelar', style: TextStyle(color: Colors.grey)),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.verdePrimario,
              foregroundColor: Colors.white,
            ),
            child: const Text('Confirmar'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    setState(() => _actionLoading = true);
    try {
      final updated = await ServiceLocator.finishRoute(_route!.id);
      if (mounted) setState(() => _route = updated);
    } catch (e) {
      _showSnack(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _actionLoading = false);
    }
  }

  void _showSnack(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(msg), backgroundColor: Colors.red.shade700),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.fondoPantalla,
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        foregroundColor: Colors.white,
        title: Text(
          _route?.name ?? 'Detalle de la Ruta',
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(onPressed: _loadDetails, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: _loading
          ? const LoadingWidget()
          : _error != null
              ? Center(child: Text(_error!, style: const TextStyle(color: Colors.grey)))
              : _buildDetailsBody(),
    );
  }

  Widget _buildDetailsBody() {
    final route = _route!;
    final isPending = route.status == RouteStatus.pending;
    final isInProgress = route.status == RouteStatus.inProgress;
    final isCompleted = route.status == RouteStatus.completed;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildInfoCard(route),
          const SizedBox(height: 20),
          if (_stops.isNotEmpty) _buildMapSection(),
          if (_simUpdate != null) ...[
            const SizedBox(height: 12),
            _buildSimulationInfoCard(),
          ],
          const SizedBox(height: 24),
          if (isPending) _buildStartButton(),
          if (isInProgress) _buildFinishButton(),
          if (isCompleted) _buildCompletedWidget(),
        ],
      ),
    );
  }

  Widget _buildInfoCard(RouteEntity route) {
    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: 2,
      shadowColor: Colors.black12,
      color: Colors.white,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(
                    route.name,
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                ),
                const SizedBox(width: 8),
                StatusBadge(status: route.status, label: route.statusLabel),
              ],
            ),
            if (route.description != null) ...[
              const SizedBox(height: 6),
              Text(
                route.description!,
                style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
              ),
            ],
            const Divider(height: 24),
            InfoRow(icon: Icons.calendar_today_outlined, label: 'Fecha', value: route.scheduledDate),
            const SizedBox(height: 10),
            InfoRow(icon: Icons.access_time_outlined, label: 'Hora programada', value: route.scheduledTime),
            if (_stops.isNotEmpty) ...[
              const SizedBox(height: 10),
              InfoRow(icon: Icons.place_outlined, label: 'Paradas', value: '${_stops.length} puntos'),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildMapSection() {
    return Column(
      children: [
        const Padding(
          padding: EdgeInsets.only(left: 4, bottom: 8),
          child: Text(
            'Recorrido',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
          ),
        ),
        ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: SizedBox(
            height: 280,
            child: RouteStopsMap(
              stops: _stops,
              simulate: RouteSimulation.instance.isRunning,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSimulationInfoCard() {
    final u = _simUpdate!;
    final etaSec = (u.etaMinutes * 60).round();
    final etaStr = etaSec >= 60
        ? '${etaSec ~/ 60}m ${etaSec % 60}s'
        : '${etaSec}s';

    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      color: AppColors.verdeIniciado.withValues(alpha: 0.15),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.navigation_rounded, size: 18, color: AppColors.verdePrimario),
                const SizedBox(width: 8),
                Text(
                  'Simulación en curso',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: AppColors.verdePrimario,
                  ),
                ),
              ],
            ),
            const Divider(height: 18),
            _infoRow(Icons.flag_rounded, 'Próxima parada', 'Parada #${u.nextStopOrder}'),
            const SizedBox(height: 6),
            _infoRow(Icons.straighten_rounded, 'Distancia', '${u.distanceKm.toStringAsFixed(2)} km'),
            const SizedBox(height: 6),
            _infoRow(Icons.timer_rounded, 'Tiempo estimado', etaStr),
            const SizedBox(height: 6),
            _infoRow(Icons.location_on_rounded, 'Coordenadas',
                '${u.currentLat.toStringAsFixed(4)}, ${u.currentLng.toStringAsFixed(4)}'),
          ],
        ),
      ),
    );
  }

  Widget _infoRow(IconData icon, String label, String value) {
    return Row(
      children: [
        Icon(icon, size: 15, color: Colors.grey.shade600),
        const SizedBox(width: 8),
        Text(
          '$label: ',
          style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
        ),
        Expanded(
          child: Text(
            value,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            textAlign: TextAlign.end,
          ),
        ),
      ],
    );
  }

  Widget _buildStartButton() {
    return ElevatedButton.icon(
      onPressed: _actionLoading ? null : _startRoute,
      icon: _actionLoading
          ? const SizedBox(
              width: 18,
              height: 18,
              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
            )
          : const Icon(Icons.play_arrow_rounded),
      label: const Text(
        'Iniciar recolección',
        style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
      ),
      style: ElevatedButton.styleFrom(
        backgroundColor: AppColors.verdePrimario,
        foregroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(vertical: 14),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  Widget _buildFinishButton() {
    return ElevatedButton.icon(
      onPressed: _actionLoading ? null : _finishRoute,
      icon: _actionLoading
          ? const SizedBox(
              width: 18,
              height: 18,
              child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
            )
          : const Icon(Icons.check_circle_outline_rounded),
      label: const Text(
        'Finalizar recolección',
        style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
      ),
      style: ElevatedButton.styleFrom(
        backgroundColor: AppColors.rojoAccion,
        foregroundColor: Colors.white,
        padding: const EdgeInsets.symmetric(vertical: 14),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  Widget _buildCompletedWidget() {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14),
      decoration: BoxDecoration(
        color: AppColors.verdeIniciado.withOpacity(0.4),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.verdePrimario.withOpacity(0.5)),
      ),
      child: const Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.check_circle, color: AppColors.verdePrimario),
          SizedBox(width: 8),
          Text(
            'Ruta completada con éxito',
            style: TextStyle(
              color: AppColors.verdePrimario,
              fontWeight: FontWeight.bold,
              fontSize: 15,
            ),
          ),
        ],
      ),
    );
  }
}