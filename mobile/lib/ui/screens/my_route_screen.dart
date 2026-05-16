import 'package:flutter/material.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/service_locator.dart';
import '../widgets/route_stops_map.dart';

class MyRouteScreen extends StatefulWidget {
  const MyRouteScreen({super.key});

  @override
  State<MyRouteScreen> createState() => _MyRouteScreenState();
}

class _MyRouteScreenState extends State<MyRouteScreen> {
  RouteEntity? _route;
  List<RouteStop> _stops = [];
  bool _loading = true;
  bool _actionLoading = false;
  String? _error;
  String _userName = '';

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
    setState(() { _loading = true; _error = null; });
    try {
      final route = await ServiceLocator.getMyRoute();
      final stops = await ServiceLocator.getRouteStops(route.id);
      if (mounted) setState(() { _route = route; _stops = stops; });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _start() async {
    if (_route == null) return;
    setState(() => _actionLoading = true);
    try {
      final updated = await ServiceLocator.startRoute(_route!.id);
      if (mounted) setState(() => _route = updated);
    } catch (e) {
      _showSnack(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _actionLoading = false);
    }
  }

  Future<void> _finish() async {
    if (_route == null) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Finalizar ruta'),
        content: const Text('¿Confirmas que completaste la recolección?'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancelar')),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF2D6A2D), foregroundColor: Colors.white),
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

  Future<void> _logout() async {
    await ServiceLocator.logout();
    if (mounted) Navigator.pushReplacementNamed(context, '/');
  }

  void _showSnack(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(msg), backgroundColor: Colors.red.shade700));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey.shade50,
      appBar: AppBar(
        backgroundColor: const Color(0xFF2D6A2D),
        foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Mi ruta del día',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            Text(_userName, style: const TextStyle(fontSize: 11, color: Color(0xFFB8E0B8))),
          ],
        ),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh)),
          IconButton(onPressed: _logout, icon: const Icon(Icons.logout)),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF2D6A2D)))
          : _error != null
              ? _buildError()
              : _route == null
                  ? _buildNoRoute()
                  : _buildRoute(),
    );
  }

  Widget _buildError() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.inbox_outlined, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            Text(_error!,
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 15, color: Colors.grey)),
            const SizedBox(height: 20),
            ElevatedButton(
              onPressed: _load,
              style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF2D6A2D), foregroundColor: Colors.white),
              child: const Text('Reintentar'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNoRoute() {
    return const Center(
      child: Text('No tienes ruta asignada para hoy.',
          style: TextStyle(color: Colors.grey, fontSize: 15)),
    );
  }

  Widget _buildRoute() {
    final route = _route!;
    final isPending = route.status == RouteStatus.pending;
    final isInProgress = route.status == RouteStatus.inProgress;
    final isCompleted = route.status == RouteStatus.completed;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(child: _StatusBadge(status: route.status, label: route.statusLabel)),
          const SizedBox(height: 16),

          // Info card
          Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            elevation: 1,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(route.name,
                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  if (route.description != null) ...[
                    const SizedBox(height: 4),
                    Text(route.description!,
                        style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  ],
                  const Divider(height: 24),
                  _InfoRow(
                      icon: Icons.calendar_today,
                      label: 'Fecha',
                      value: route.scheduledDate),
                  const SizedBox(height: 8),
                  _InfoRow(
                      icon: Icons.access_time,
                      label: 'Hora de inicio',
                      value: route.scheduledTime),
                  if (_stops.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    _InfoRow(
                        icon: Icons.place_outlined,
                        label: 'Paradas',
                        value: '${_stops.length}'),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Mapa de paradas
          if (_stops.isNotEmpty) ...[
            const Text('Recorrido',
                style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: SizedBox(
                height: 260,
                child: RouteStopsMap(stops: _stops),
              ),
            ),
            const SizedBox(height: 16),
          ],

          // Acciones
          if (isPending)
            ElevatedButton.icon(
              onPressed: _actionLoading ? null : _start,
              icon: _actionLoading
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.play_arrow_rounded),
              label: const Text('Iniciar recolección',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1565C0),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
            ),

          if (isInProgress)
            ElevatedButton.icon(
              onPressed: _actionLoading ? null : _finish,
              icon: _actionLoading
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.check_circle_outline_rounded),
              label: const Text('Finalizar recolección',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF2D6A2D),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
            ),

          if (isCompleted)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 14),
              decoration: BoxDecoration(
                color: Colors.green.shade50,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.green.shade300),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.check_circle, color: Colors.green),
                  SizedBox(width: 8),
                  Text('Ruta completada',
                      style: TextStyle(
                          color: Colors.green, fontWeight: FontWeight.bold, fontSize: 15)),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  final RouteStatus status;
  final String label;
  const _StatusBadge({required this.status, required this.label});

  @override
  Widget build(BuildContext context) {
    final Color color;
    switch (status) {
      case RouteStatus.inProgress: color = Colors.blue.shade700;
      case RouteStatus.completed: color = Colors.green.shade700;
      case RouteStatus.pending: color = Colors.orange.shade700;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      decoration: BoxDecoration(
          color: color.withOpacity(0.12), borderRadius: BorderRadius.circular(20)),
      child:
          Text(label, style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 13)),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _InfoRow({required this.icon, required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 16, color: Colors.grey),
        const SizedBox(width: 8),
        Text('$label: ', style: const TextStyle(fontSize: 13, color: Colors.grey)),
        Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
      ],
    );
  }
}
