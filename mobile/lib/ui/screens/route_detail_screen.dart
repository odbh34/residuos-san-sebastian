import 'dart:async';
import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/gps_tracking_service.dart';
import '../../infrastructure/http/api_client.dart';
import '../../infrastructure/auth/token_storage.dart';
import '../../infrastructure/service_locator.dart';
import '../../infrastructure/websocket/websocket_service.dart';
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
  List<LatLng> _vehicleTrace = [];
  bool _loading = true;
  bool _actionLoading = false;
  String? _error;
  bool _gpsActive = false;
  StreamSubscription<RouteStatusChanged>? _routeStatusSub;

  @override
  void initState() {
    super.initState();
    _gpsActive = GpsTrackingService.instance.isActive;
    GpsTrackingService.instance.positionNotifier.addListener(_onGpsStatusChanged);
    _listenRouteStatus();
    _loadDetails();
  }

  void _onGpsStatusChanged() {
    if (mounted) {
      setState(() => _gpsActive = GpsTrackingService.instance.isActive);
    }
  }

  void _listenRouteStatus() {
    _routeStatusSub = ServiceLocator.wsService.routeStatusStream.listen((event) {
      if (!mounted) return;
      if (event.routeId == widget.routeId && event.status == 'completed') {
        GpsTrackingService.instance.stop();
        _loadDetails();
      }
    });
  }

  @override
  void dispose() {
    GpsTrackingService.instance.positionNotifier.removeListener(_onGpsStatusChanged);
    _routeStatusSub?.cancel();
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

      List<LatLng> trace = [];
      if (route.status == RouteStatus.completed) {
        final token = await TokenStorage().getToken();
        try {
          final res = await ApiClient().get('/vehicle-locations/${route.id}', token: token);
          if (res is List) {
            trace = res.map<LatLng>((loc) => LatLng(
              (loc['latitude'] as num).toDouble(),
              (loc['longitude'] as num).toDouble(),
            )).toList();
          }
        } catch (_) {}
      }

      if (mounted) setState(() {
        _route = route;
        _stops = stops;
        _vehicleTrace = trace;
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
      final started = await GpsTrackingService.instance.start(
        routeId: widget.routeId,
        context: context,
      );

      if (!started) {
        if (mounted) setState(() => _actionLoading = false);
        return;
      }

      final updated = await ServiceLocator.startRoute(_route!.id);
      if (mounted) {
        setState(() {
          _route = updated;
          _gpsActive = true;
        });
      }
    } catch (e) {
      GpsTrackingService.instance.stop();
      _showSnack(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _actionLoading = false);
    }
  }

  Future<void> _finishRoute() async {
    if (_route == null) return;
    GpsTrackingService.instance.stop();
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
          if (_gpsActive) ...[
            const SizedBox(height: 12),
            _buildGpsIndicator(),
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
              showOperatorLocation: true,
              vehicleTrace: _vehicleTrace.isNotEmpty ? _vehicleTrace : null,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildGpsIndicator() {
    return Card(
      elevation: 2,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      color: AppColors.verdeIniciado.withValues(alpha: 0.15),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            Container(
              width: 14,
              height: 14,
              decoration: BoxDecoration(
                color: AppColors.verdePrimario,
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: AppColors.verdePrimario.withValues(alpha: 0.5),
                    blurRadius: 6,
                    spreadRadius: 1,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            const Text(
              'GPS activo — enviando ubicación',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: AppColors.verdePrimario,
              ),
            ),
          ],
        ),
      ),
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
