import 'package:flutter/material.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/service_locator.dart';
import '../widgets/route_stops_map.dart';

// --- ENUM PARA EL CONTROL DEL FILTRO DE FECHAS ---
enum DateFilter { today, thisWeek, thisMonth }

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
    setState(() { _loading = true; _error = null; });
    try {
      // 1. Traemos todas las rutas del sistema y el usuario que inició sesión
      final allRoutes = await ServiceLocator.getRoutes(); 
      final currentUser = await ServiceLocator.getSavedUser();

      if (mounted) {
        setState(() {
          if (currentUser != null) {
            // 2. Filtramos LOCALMENTE: Solo nos quedamos con las rutas que le pertenecen a este operario
            // REVISA AQUÍ: Cambia 'operatorId' por el nombre exacto del campo en tu RouteEntity (ej. route.userId, route.operator, etc.)
            _routes = allRoutes.where((route) => route.operatorId == currentUser.id).toList();
          } else {
            _routes = [];
          }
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
    if (mounted) {
      Navigator.pushNamedAndRemoveUntil(context, '/', (route) => false);
    }
  }

  // --- LÓGICA DE FILTRADO DE FECHAS ---
  List<RouteEntity> get _filteredRoutes {
    final now = DateTime.now();
    return _routes.where((route) {
      try {
        DateTime routeDate;
        if (route.scheduledDate.contains('-')) {
          final parts = route.scheduledDate.split('-');
          routeDate = parts[0].length == 4 
              ? DateTime.parse(route.scheduledDate) 
              : DateTime(int.parse(parts[2]), int.parse(parts[1]), int.parse(parts[0]));
        } else if (route.scheduledDate.contains('/')) {
          final parts = route.scheduledDate.split('/');
          routeDate = parts[0].length == 4 
              ? DateTime(int.parse(parts[0]), int.parse(parts[1]), int.parse(parts[2]))
              : DateTime(int.parse(parts[2]), int.parse(parts[1]), int.parse(parts[0]));
        } else {
          routeDate = DateTime.parse(route.scheduledDate);
        }

        final routeDateOnly = DateTime(routeDate.year, routeDate.month, routeDate.day);
        final todayOnly = DateTime(now.year, now.month, now.day);

        switch (_selectedFilter) {
          case DateFilter.today:
            return routeDateOnly.isAtSameMomentAs(todayOnly);
          case DateFilter.thisWeek:
            final maxDeliveryDate = todayOnly.add(const Duration(days: 7));
            return (routeDateOnly.isAtSameMomentAs(todayOnly) || routeDateOnly.isAfter(todayOnly)) &&
                   (routeDateOnly.isAtSameMomentAs(maxDeliveryDate) || routeDateOnly.isBefore(maxDeliveryDate));
          case DateFilter.thisMonth:
            final maxMonthDate = todayOnly.add(const Duration(days: 30));
            return (routeDateOnly.isAtSameMomentAs(todayOnly) || routeDateOnly.isAfter(todayOnly)) &&
                   (routeDateOnly.isAtSameMomentAs(maxMonthDate) || routeDateOnly.isBefore(maxMonthDate));
        }
      } catch (e) {
        return _selectedFilter == DateFilter.thisMonth;
      }
    }).toList();
  }

  void _navigateToDetails(RouteEntity route) async {
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => _RouteDetailSubScreen(routeId: route.id)),
    );
    _load(); 
  }

  @override
  Widget build(BuildContext context) {
    const colorFondoPantalla = Color(0xFFF1F5F0);
    const colorPrimarioVerdeOscuro = Color(0xFF1B5E20);
    final filteredList = _filteredRoutes;

    return Scaffold(
      backgroundColor: colorFondoPantalla,
      appBar: AppBar(
        backgroundColor: colorPrimarioVerdeOscuro,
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
                const Text('Gestión de Rutas', 
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
                Text(_userName.isEmpty ? 'Operador' : _userName, 
                    style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.7))),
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
            child: _DateFilterChips(
              selectedFilter: _selectedFilter,
              onFilterChanged: (filter) => setState(() => _selectedFilter = filter),
            ),
          ),
          const SizedBox(height: 12),
          
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator(color: colorPrimarioVerdeOscuro))
                : _error != null
                    ? _buildErrorBlock()
                    : Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        child: filteredList.isEmpty
                            ? const Center(child: Text('No tienes rutas para el día de hoy', style: TextStyle(color: Colors.grey)))
                            : RefreshIndicator(
                                onRefresh: _load,
                                color: colorPrimarioVerdeOscuro,
                                child: ListView.builder(
                                  padding: const EdgeInsets.only(bottom: 80),
                                  itemCount: filteredList.length,
                                  itemBuilder: (_, i) => _RouteCard(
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

  Widget _buildErrorBlock() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.wifi_off, size: 48, color: Colors.grey),
          const SizedBox(height: 12),
          Text(_error!, style: TextStyle(color: Colors.grey.shade600), textAlign: TextAlign.center),
          const SizedBox(height: 8),
          ElevatedButton(
            onPressed: _load,
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1B5E20), foregroundColor: Colors.white),
            child: const Text('Reintentar'),
          ),
        ],
      ),
    );
  }
}

// ── TARJETA DEL OPERADOR SIN BOTONES DE ACCIÓN INTERNOS ───────────────────
class _RouteCard extends StatelessWidget {
  final RouteEntity route;
  final VoidCallback onTap; // Requisito para que funcione el clic desde la lista

  const _RouteCard({required this.route, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final isCompleted = route.status == RouteStatus.completed;

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      color: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: 2,
      shadowColor: Colors.black12,
      child: InkWell(
        onTap: onTap, // <--- Esto hace que responda al toque
        borderRadius: BorderRadius.circular(16),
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
                      style: TextStyle(
                        fontWeight: FontWeight.bold, 
                        fontSize: 16, 
                        color: isCompleted ? Colors.grey : Colors.black87
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  _StatusBadge(status: route.status, label: route.statusLabel),
                ],
              ),
              if (route.description != null) ...[
                const SizedBox(height: 6),
                Text(
                  route.description!, 
                  style: const TextStyle(fontSize: 13, color: Color(0xFF616161), height: 1.3)
                ),
              ],
              const SizedBox(height: 14),
              Row(
                children: [
                  const Icon(Icons.access_time_outlined, size: 15, color: Colors.black54),
                  const SizedBox(width: 6),
                  Text(
                    '${route.scheduledDate}  •  ${route.scheduledTime}', 
                    style: const TextStyle(fontSize: 12, color: Colors.black54, fontWeight: FontWeight.w500)
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ── SUB-PANTALLA INTERNA DE DETALLE CON MAPA Y ACCIONES DIRECTAS ──────────

class _RouteDetailSubScreen extends StatefulWidget {
  final String routeId;
  const _RouteDetailSubScreen({required this.routeId});

  @override
  State<_RouteDetailSubScreen> createState() => _RouteDetailSubScreenState();
}

class _RouteDetailSubScreenState extends State<_RouteDetailSubScreen> {
  RouteEntity? _route;
  List<RouteStop> _stops = [];
  bool _loading = true;
  bool _actionLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadDetails();
  }

  Future<void> _loadDetails() async {
    setState(() { _loading = true; _error = null; });
    try {
      final routes = await ServiceLocator.getRoutes();
      final route = routes.firstWhere((r) => r.id == widget.routeId);
      final stops = await ServiceLocator.getRouteStops(route.id);
      if (mounted) setState(() { _route = route; _stops = stops; });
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
    } catch (e) {
      _showSnack(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _actionLoading = false);
    }
  }

  Future<void> _finishRoute() async {
    if (_route == null) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Finalizar ruta', style: TextStyle(fontWeight: FontWeight.bold)),
        content: const Text('¿Confirmas que completaste la recolección de esta ruta?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancelar', style: TextStyle(color: Colors.grey))),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1B5E20), foregroundColor: Colors.white),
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
        SnackBar(content: Text(msg), backgroundColor: Colors.red.shade700));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F0),
      appBar: AppBar(
        backgroundColor: const Color(0xFF1B5E20),
        foregroundColor: Colors.white,
        title: Text(_route?.name ?? 'Detalle de la Ruta', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        actions: [
          IconButton(onPressed: _loadDetails, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: Color(0xFF1B5E20)))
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
          // SE ELIMINÓ EL BADGE DE AQUÍ (ESTABA FUERA)

          Card(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            elevation: 2,
            shadowColor: Colors.black12,
            color: Colors.white,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // AHORA EL BADGE ESTÁ AQUÍ ADENTRO JUNTO AL NOMBRE
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(route.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      ),
                      const SizedBox(width: 8),
                      _StatusBadge(status: route.status, label: route.statusLabel),
                    ],
                  ),
                  if (route.description != null) ...[
                    const SizedBox(height: 6),
                    Text(route.description!, style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  ],
                  const Divider(height: 24),
                  _InfoRow(icon: Icons.calendar_today_outlined, label: 'Fecha', value: route.scheduledDate),
                  const SizedBox(height: 10),
                  _InfoRow(icon: Icons.access_time_outlined, label: 'Hora programada', value: route.scheduledTime),
                  if (_stops.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    _InfoRow(icon: Icons.place_outlined, label: 'Paradas', value: '${_stops.length} puntos'),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 20),

          if (_stops.isNotEmpty) ...[
            const Padding(
              padding: EdgeInsets.only(left: 4, bottom: 8),
              child: Text('Recorrido', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
            ),
            ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: SizedBox(
                height: 280,
                child: RouteStopsMap(stops: _stops),
              ),
            ),
            const SizedBox(height: 24),
          ],

          if (isPending)
            ElevatedButton.icon(
              onPressed: _actionLoading ? null : _startRoute,
              icon: _actionLoading
                  ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.play_arrow_rounded),
              label: const Text('Iniciar recolección', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1B5E20),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),

          if (isInProgress)
            ElevatedButton.icon(
              onPressed: _actionLoading ? null : _finishRoute,
              icon: _actionLoading
                  ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.check_circle_outline_rounded),
              label: const Text('Finalizar recolección', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFD32F2F),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),

          if (isCompleted)
            Container(
              padding: const EdgeInsets.symmetric(vertical: 14),
              decoration: BoxDecoration(
                color: const Color(0xFFB8F9A5).withOpacity(0.4),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: const Color(0xFF1B5E20).withOpacity(0.5)),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.check_circle, color: Color(0xFF1B5E20)),
                  SizedBox(width: 8),
                  Text('Ruta completada con éxito', style: TextStyle(color: Color(0xFF1B5E20), fontWeight: FontWeight.bold, fontSize: 15)),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

// ── RECOMPONENTES COMPARTIDOS ──────────────────────

class _DateFilterChips extends StatelessWidget {
  final DateFilter selectedFilter;
  final ValueChanged<DateFilter> onFilterChanged;

  const _DateFilterChips({required this.selectedFilter, required this.onFilterChanged});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        _buildChip('Hoy', DateFilter.today),
        const SizedBox(width: 10),
        _buildChip('Esta semana', DateFilter.thisWeek),
        const SizedBox(width: 10),
        _buildChip('Este mes', DateFilter.thisMonth),
      ],
    );
  }

  Widget _buildChip(String label, DateFilter filter) {
    final bool isActive = selectedFilter == filter;
    return GestureDetector(
      onTap: () => onFilterChanged(filter),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
            color: isActive ? const Color(0xFF1B5E20) : const Color(0xFFEEEEEE),
            borderRadius: BorderRadius.circular(20),
            border: isActive ? null : Border.all(color: const Color(0xFFE0E0E0))),
        child: Text(label,
            style: TextStyle(
                color: isActive ? Colors.white : const Color(0xFF757575),
                fontWeight: isActive ? FontWeight.bold : FontWeight.w500,
                fontSize: 14)),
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
    const colorVerdeIniciado = Color(0xFFB8F9A5);
    const colorCelestePendiente = Color(0xFFE0F2FE);
    const colorRojoFinalizado = Color(0xFFFFCDD2);

    Color colorFondo;
    Color colorTexto;

    switch (status) {
      case RouteStatus.inProgress:
        colorFondo = colorVerdeIniciado;
        colorTexto = const Color(0xFF1B5E20);
        break;
      case RouteStatus.completed:
        colorFondo = colorRojoFinalizado;
        colorTexto = const Color(0xFFD32F2F);
        break;
      case RouteStatus.pending:
        colorFondo = colorCelestePendiente;
        colorTexto = const Color(0xFF0369A1);
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: colorFondo, borderRadius: BorderRadius.circular(6)),
      child: Text(
        label.toUpperCase(),
        style: TextStyle(color: colorTexto, fontWeight: FontWeight.bold, fontSize: 11, letterSpacing: 0.3),
      ),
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
        Icon(icon, size: 16, color: Colors.grey.shade600),
        const SizedBox(width: 8),
        Text('$label: ', style: const TextStyle(fontSize: 13, color: Colors.grey)),
        Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Colors.black87)),
      ],
    );
  }
}