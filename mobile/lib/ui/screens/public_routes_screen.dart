import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../infrastructure/service_locator.dart';

// --- ENUM PARA EL CONTROL DEL FILTRO ---
enum DateFilter { today, thisWeek, thisMonth }

const _center = LatLng(-13.5350, -71.9147);

// Colores modernos y con buen contraste para las rutas
const _routeColors = [
  Color(0xFFef4444), Color(0xFF3b82f6), Color(0xFF22c55e), Color(0xFFf59e0b),
  Color(0xFF8b5cf6), Color(0xFFec4899), Color(0xFF14b8a6), Color(0xFFf97316),
];

class PublicRoutesScreen extends StatefulWidget {
  const PublicRoutesScreen({super.key});

  @override
  State<PublicRoutesScreen> createState() => _PublicRoutesScreenState();
}

class _PublicRoutesScreenState extends State<PublicRoutesScreen> {
  List<RouteEntity> _routes = [];
  bool _loading = true;
  String? _error;
  
  // Controladores de estado para el filtro de fechas y pestañas
  DateFilter _selectedFilter = DateFilter.today;
  final PageController _pageController = PageController();
  int _currentViewIndex = 0;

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
    setState(() { _loading = true; _error = null; });
    try {
      final routes = await ServiceLocator.getRoutes();
      if (mounted) setState(() => _routes = routes);
    } catch (e) {
      if (mounted) setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  // LOGICA FILTRADO DE FECHAS (Flexible para soportar formatos DD-MM-YYYY y YYYY-MM-DD)
  List<RouteEntity> get _filteredRoutes {
    final now = DateTime.now();

    return _routes.where((route) {
      try {
        DateTime routeDate;

        if (route.scheduledDate.contains('-')) {
          final parts = route.scheduledDate.split('-');
          if (parts[0].length == 4) {
            routeDate = DateTime.parse(route.scheduledDate); // YYYY-MM-DD
          } else {
            routeDate = DateTime(int.parse(parts[2]), int.parse(parts[1]), int.parse(parts[0])); // DD-MM-YYYY
          }
        } else if (route.scheduledDate.contains('/')) {
          final parts = route.scheduledDate.split('/');
          if (parts[0].length == 4) {
            routeDate = DateTime(int.parse(parts[0]), int.parse(parts[1]), int.parse(parts[2])); // YYYY/MM/DD
          } else {
            routeDate = DateTime(int.parse(parts[2]), int.parse(parts[1]), int.parse(parts[0])); // DD/MM/YYYY
          }
        } else {
          routeDate = DateTime.parse(route.scheduledDate);
        }

        final routeDateOnly = DateTime(routeDate.year, routeDate.month, routeDate.day);
        final todayOnly = DateTime(now.year, now.month, now.day);

        switch (_selectedFilter) {
          case DateFilter.today:
            return routeDateOnly.isAtSameMomentAs(todayOnly);

          case DateFilter.thisWeek:
            // Ventana móvil de 7 días hacia el futuro
            final maxDeliveryDate = todayOnly.add(const Duration(days: 7));
            return (routeDateOnly.isAtSameMomentAs(todayOnly) || routeDateOnly.isAfter(todayOnly)) &&
                   (routeDateOnly.isAtSameMomentAs(maxDeliveryDate) || routeDateOnly.isBefore(maxDeliveryDate));

          case DateFilter.thisMonth:
            // Ventana móvil de 30 días hacia el futuro
            final maxMonthDate = todayOnly.add(const Duration(days: 30));
            return (routeDateOnly.isAtSameMomentAs(todayOnly) || routeDateOnly.isAfter(todayOnly)) &&
                   (routeDateOnly.isAtSameMomentAs(maxMonthDate) || routeDateOnly.isBefore(maxMonthDate));
        }
      } catch (e) {
        return _selectedFilter == DateFilter.thisMonth; // En caso de error, se mantiene en mensual
      }
    }).toList();
  }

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
    const colorFondoPantalla = Color(0xFFF1F5F0);
    const colorPrimarioVerdeOscuro = Color(0xFF1B5E20);
    final filteredList = _filteredRoutes;

    return Scaffold(
      backgroundColor: colorFondoPantalla,
      appBar: AppBar(
        backgroundColor: colorPrimarioVerdeOscuro,
        elevation: 0,
        foregroundColor: Colors.white,
        title: Row(
          children: [
            const Icon(Icons.local_shipping_outlined, color: Colors.white, size: 24),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Rutas de recolección', 
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white)),
                Text('Municipalidad de San Sebastián', 
                    style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.6))),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh, color: Colors.white)),
        ],
      ),
      body: Column(
        children: [
          const SizedBox(height: 8),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _CustomTabSelector(
              currentTabIndex: _currentViewIndex,
              onTabSelected: _onViewChanged,
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _DateFilterChips(
              selectedFilter: _selectedFilter,
              onFilterChanged: (filter) => setState(() => _selectedFilter = filter),
            ),
          ),
          const SizedBox(height: 16),
          
          Expanded(
            child: PageView(
              controller: _pageController,
              onPageChanged: (index) => setState(() => _currentViewIndex = index),
              physics: const ClampingScrollPhysics(),
              children: [
                _ListTab(
                  routes: filteredList,
                  loading: _loading,
                  error: _error,
                  onRetry: _load,
                ),
                _MapTab(
                  routes: filteredList,
                  loading: _loading,
                ),
              ],
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => Navigator.pushNamed(context, '/login'),
        backgroundColor: const Color(0xFF1B5E20),
        foregroundColor: Colors.white,
        icon: const Icon(Icons.person),
        label: const Text('Soy operador', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
    );
  }
}

// ── Lista de Rutas ─────────────────────────────────

class _ListTab extends StatelessWidget {
  final List<RouteEntity> routes;
  final bool loading;
  final String? error;
  final VoidCallback onRetry;

  const _ListTab({
    required this.routes,
    required this.loading,
    required this.error,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    if (loading) return const Center(child: CircularProgressIndicator(color: Color(0xFF1B5E20)));
    if (error != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.wifi_off, size: 48, color: Colors.grey),
            const SizedBox(height: 12),
            Text('No se pudo cargar', style: TextStyle(color: Colors.grey.shade600)),
            const SizedBox(height: 8),
            ElevatedButton(
              onPressed: onRetry,
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF1B5E20), foregroundColor: Colors.white),
              child: const Text('Reintentar'),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: routes.isEmpty
          ? const Center(child: Text('No hay rutas para este período', style: TextStyle(color: Colors.grey)))
          : RefreshIndicator(
              onRefresh: () async => onRetry(),
              color: const Color(0xFF1B5E20),
              child: ListView.builder(
                padding: const EdgeInsets.only(bottom: 80),
                itemCount: routes.length,
                itemBuilder: (_, i) => _RouteCard(route: routes[i]),
              ),
            ),
    );
  }
}

class _RouteCard extends StatelessWidget {
  final RouteEntity route;
  const _RouteCard({required this.route});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      color: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: 2,
      shadowColor: Colors.black12,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(route.name,
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.black87)),
                ),
                const SizedBox(width: 8),
                _StatusBadge(status: route.status, label: route.statusLabel),
              ],
            ),
            if (route.description != null) ...[
              const SizedBox(height: 6),
              Text(route.description!, 
                  style: const TextStyle(fontSize: 13, color: Color(0xFF616161), height: 1.3)),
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
    );
  }
}

// ── Mapa de Rutas ──

class _MapTab extends StatefulWidget {
  final List<RouteEntity> routes;
  final bool loading;
  const _MapTab({required this.routes, required this.loading});

  @override
  State<_MapTab> createState() => _MapTabState();
}

class _MapTabState extends State<_MapTab> {
  final Map<String, List<RouteStop>> _stops = {};
  final MapController _mapController = MapController();
  bool _loadingStops = false;
  // REFACTOR: Guardamos el ÍNDICE de la ruta seleccionada para la navegación secuencial
  int? _selectedRouteIndex; 

  RouteEntity? get _selectedRoute => _selectedRouteIndex == null
      ? null
      : widget.routes[_selectedRouteIndex!];

  @override
  void didUpdateWidget(_MapTab old) {
    super.didUpdateWidget(old);
    if (!widget.loading && (old.loading || old.routes != widget.routes)) {
      _loadStops();
    }
  }

  @override
  void initState() {
    super.initState();
    if (!widget.loading) _loadStops();
  }

  @override
  void dispose() {
    _mapController.dispose();
    super.dispose();
  }

  Future<void> _loadStops() async {
    if (_loadingStops) return;
    setState(() => _loadingStops = true);
    final entries = await Future.wait(
      widget.routes.map((r) async {
        try {
          final stops = await ServiceLocator.getRouteStops(r.id);
          return MapEntry(r.id, stops);
        } catch (_) {
          return MapEntry(r.id, <RouteStop>[]);
        }
      }),
    );
    if (mounted) {
      setState(() {
        _stops.clear();
        _stops.addEntries(entries);
        _loadingStops = false;
        // Si hay un índice seleccionado, pero la lista cambió, deseleccionamos por seguridad
        _selectedRouteIndex = null; 
      });
    }
  }

  // Centraliza el movimiento de cámara a la ruta seleccionada
  void _centerMapOnRoute(String routeId) {
    final stops = _stops[routeId] ?? [];
    if (stops.isNotEmpty) {
      final avgLat = stops.map((s) => s.latitude).reduce((a, b) => a + b) / stops.length;
      final avgLng = stops.map((s) => s.longitude).reduce((a, b) => a + b) / stops.length;
      _mapController.move(LatLng(avgLat, avgLng), 14);
    }
  }

  // NUEVA LÓGICA DE NAVEGACIÓN SECUENCIAL (Siguiente/Atrás)
  void _navigateSelection(int direction) {
    if (widget.routes.isEmpty || _selectedRouteIndex == null) return;
    
    setState(() {
      int nextIndex = _selectedRouteIndex! + direction;
      // Controlamos desbordamiento secuencial (del último al primero y viceversa)
      if (nextIndex >= widget.routes.length) nextIndex = 0;
      if (nextIndex < 0) nextIndex = widget.routes.length - 1;
      
      _selectedRouteIndex = nextIndex;
      _centerMapOnRoute(widget.routes[nextIndex].id);
    });
  }

  @override
  Widget build(BuildContext context) {
    if (widget.loading || _loadingStops) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF1B5E20)));
    }

    final hasSelection = _selectedRouteIndex != null;
    final polylines = <Polyline>[];
    final markers = <Marker>[];

    for (var i = 0; i < widget.routes.length; i++) {
      final route = widget.routes[i];
      final stops = _stops[route.id] ?? [];
      if (stops.length < 2) continue;

      final isSelected = i == _selectedRouteIndex;
      final baseColor = hasSelection && isSelected ? const Color(0xFF1B5E20) : _routeColors[i % _routeColors.length];
      final color = hasSelection && !isSelected ? baseColor.withOpacity(0.20) : baseColor;
      final strokeWidth = isSelected ? 5.5 : 3.5;
      final points = stops.map((s) => LatLng(s.latitude, s.longitude)).toList();

      polylines.add(Polyline(points: points, strokeWidth: strokeWidth, color: color));

      for (final stop in stops) {
        final markerSize = isSelected ? 28.0 : 24.0;
        markers.add(Marker(
          point: LatLng(stop.latitude, stop.longitude),
          width: markerSize,
          height: markerSize,
          child: GestureDetector(
            onTap: () {
              setState(() => _selectedRouteIndex = i);
              _centerMapOnRoute(route.id);
            },
            child: Container(
              decoration: BoxDecoration(
                color: color,
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white, width: 2),
                boxShadow: const [BoxShadow(color: Colors.black12, blurRadius: 4, offset: Offset(0, 2))],
              ),
              alignment: Alignment.center,
              child: Text('${stop.order}',
                  style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
            ),
          ),
        ));
      }
    }

    return Stack(
      children: [
        FlutterMap(
          mapController: _mapController,
          options: MapOptions(
            initialCenter: _center,
            initialZoom: 13,
            onTap: (_, __) => setState(() => _selectedRouteIndex = null),
          ),
          children: [
            TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: 'com.residuos.mobile',
            ),
            if (polylines.isNotEmpty) PolylineLayer(polylines: polylines),
            if (markers.isNotEmpty) MarkerLayer(markers: markers),
          ],
        ),
        if (_selectedRoute != null)
          Positioned(
            top: 16,
            left: 12,
            right: 12,
            child: _SelectedRouteCard(
              route: _selectedRoute!,
              stops: _stops[_selectedRoute!.id] ?? [],
              onDismiss: () => setState(() => _selectedRouteIndex = null),
              // Conectamos los nuevos callbacks de navegación
              onPrevious: () => _navigateSelection(-1),
              onNext: () => _navigateSelection(1),
            ),
          ),
      ],
    );
  }
}

// ── TARJETA DETALLE CON BOTONES DE NAVEGACIÓN SECUENCIAL ──

class _SelectedRouteCard extends StatelessWidget {
  final RouteEntity route;
  final List<RouteStop> stops;
  final VoidCallback onDismiss;
  // NUEVOS: Callbacks para manejar la navegación desde la tarjeta
  final VoidCallback onPrevious; 
  final VoidCallback onNext;

  const _SelectedRouteCard({
    required this.route,
    required this.stops,
    required this.onDismiss,
    required this.onPrevious,
    required this.onNext,
  });

  @override
  Widget build(BuildContext context) {
    const colorTextoPrimario = Color(0xFF1B5E20);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: const [BoxShadow(color: Colors.black12, blurRadius: 10, offset: Offset(0, 2))],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch, // Estiramos para los botones inferiores
        children: [
          Row(
            children: [
              Expanded(
                child: Text(route.name,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.black87)),
              ),
              _StatusBadge(status: route.status, label: route.statusLabel),
              const SizedBox(width: 12),
              GestureDetector(
                onTap: onDismiss,
                child: const Icon(Icons.close, size: 20, color: Colors.grey),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              const Icon(Icons.access_time_outlined, size: 14, color: Colors.grey),
              const SizedBox(width: 5),
              Text('${route.scheduledDate}  •  ${route.scheduledTime}', style: const TextStyle(fontSize: 12, color: Colors.black54)),
              const SizedBox(width: 14),
              const Icon(Icons.place_outlined, size: 14, color: Colors.grey),
              const SizedBox(width: 4),
              Text('${stops.length} paradas', style: const TextStyle(fontSize: 12, color: Colors.black54)),
            ],
          ),
          
          const Divider(height: 3, thickness: 0.5),

          // NUEVA FILA DE ACCIONES SECUENCIALES
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              // Botón Atrás
              TextButton.icon(
                onPressed: onPrevious,
                icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 14, color: colorTextoPrimario),
                label: const Text('Anterior', 
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: colorTextoPrimario)),
                style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10)),
              ),
              
              // Botón Siguiente
              TextButton.icon(
                onPressed: onNext,
                icon: const Text('Siguiente', 
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: colorTextoPrimario)),
                label: const Icon(Icons.arrow_forward_ios_rounded, size: 14, color: colorTextoPrimario),
                style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 10)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ── Recomponentes Comunes (Visuales) ──

class _CustomTabSelector extends StatelessWidget {
  final int currentTabIndex;
  final ValueChanged<int> onTabSelected;

  const _CustomTabSelector({required this.currentTabIndex, required this.onTabSelected});

  @override
  Widget build(BuildContext context) {
    const colorVerdeActivo = Color(0xFF1B5E20); 
    const colorGrisInactivo = Color(0xFF5F6368);

    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: const Color(0xFFE8EFEA),
        borderRadius: BorderRadius.circular(30),
        border: Border.all(color: const Color(0xFFD8E2DC)),
      ),
      child: Row(
        children: [
          Expanded(child: _buildTabItem(Icons.list_alt_rounded, 'Lista', 0)),
          Expanded(child: _buildTabItem(Icons.map_outlined, 'Mapa', 1)),
        ],
      ),
    );
  }

  Widget _buildTabItem(IconData icon, String label, int index) {
    const colorVerdeActivo = Color(0xFF1B5E20);
    const colorGrisInactivo = Color(0xFF5F6368);
    final isSelected = currentTabIndex == index;

    return GestureDetector(
      onTap: () => onTabSelected(index),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: isSelected ? colorVerdeActivo : Colors.transparent,
          borderRadius: BorderRadius.circular(25),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 20, color: isSelected ? Colors.white : colorGrisInactivo),
            const SizedBox(width: 8),
            Text(label, style: TextStyle(fontWeight: FontWeight.w600, color: isSelected ? Colors.white : colorGrisInactivo)),
          ],
        ),
      ),
    );
  }
}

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
    Color colorFondo;
    Color colorTexto;

    switch (status) {
      case RouteStatus.inProgress:
        colorFondo = const Color(0xFFB8F9A5); colorTexto = const Color(0xFF1B5E20); break;
      case RouteStatus.completed:
        colorFondo = const Color(0xFFFFCDD2); colorTexto = const Color(0xFFD32F2F); break;
      case RouteStatus.pending:
        colorFondo = const Color(0xFFE0F2FE); colorTexto = const Color(0xFF0369A1); break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: colorFondo, borderRadius: BorderRadius.circular(6)),
      child: Text(label.toUpperCase(),
          style: TextStyle(color: colorTexto, fontWeight: FontWeight.bold, fontSize: 11, letterSpacing: 0.3)),
    );
  }
}