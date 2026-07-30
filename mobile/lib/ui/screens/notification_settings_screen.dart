import 'package:flutter/material.dart';
import '../../domain/entities/route.dart';
import '../../domain/entities/route_stop.dart';
import '../../domain/entities/user.dart';
import '../../domain/entities/zone.dart';
import '../../infrastructure/http/api_client.dart';
import '../../infrastructure/auth/token_storage.dart';
import '../../main.dart';
import '../shared/app_colors.dart';
import '../widgets/app_drawer.dart';

class NotificationSettingsScreen extends StatefulWidget {
  const NotificationSettingsScreen({super.key});

  @override
  State<NotificationSettingsScreen> createState() =>
      _NotificationSettingsScreenState();
}

class _NotificationSettingsScreenState extends State<NotificationSettingsScreen> {
  final _storage = TokenStorage();
  User? _user;

  bool _loading = true;
  String? _error;

  List<RouteEntity> _routes = [];
  final Map<String, List<RouteStop>> _routeStops = {};
  String? _selectedRouteId;
  final Set<String> _selectedStopIds = {};
  final Map<String, int> _stopDistances = {};
  bool _scheduleChangeEnabled = true;

  static const _distanceOptions = [100, 200, 500];

  List<RouteStop> get _currentStops {
    if (_selectedRouteId == null) return [];
    return _routeStops[_selectedRouteId!] ?? [];
  }

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final token = await _storage.getToken();
      if (token == null) {
        setState(() => _error = 'No has iniciado sesión.');
        return;
      }

      final userInfo = await _storage.getUserInfo();
      _user = User(
        id: userInfo['id'] ?? '',
        name: userInfo['name'] ?? '',
        email: userInfo['email'] ?? '',
        role: UserRole.values.firstWhere(
          (e) => e.name == userInfo['role'],
          orElse: () => UserRole.citizen,
        ),
        zone: userInfo['zone'],
      );
      final zoneName = _user?.zone;
      final client = ApiClient();

      List<RouteEntity> routes = [];
      final routeStops = <String, List<RouteStop>>{};

      if (zoneName != null && zoneName.isNotEmpty) {
        final zones = await client.get('/zones', token: token) as List;
        final matched = zones.cast<Map<String, dynamic>>().firstWhere(
              (z) =>
                  z['name'] == zoneName ||
                  z['number'].toString() ==
                      zoneName.replaceAll(RegExp(r'[^0-9]'), ''),
              orElse: () => <String, dynamic>{},
            );
        if (matched.isNotEmpty) {
          final zone = Zone.fromJson(matched);
          final rawRoutes = await client.get(
            '/routes?zoneId=${zone.id}',
            token: token,
          ) as List;

          for (final r in rawRoutes) {
            final route = RouteEntity.fromJson(r as Map<String, dynamic>);
            if (route.status == RouteStatus.completed) continue;
            routes.add(route);
            final rawStops = await client.get(
              '/routes/${route.id}/stops',
              token: token,
            ) as List;
            final stops = rawStops
                .map((s) => RouteStop.fromJson(s as Map<String, dynamic>))
                .toList();
            stops.sort((a, b) {
              if (a.label != null && b.label != null) return a.label!.compareTo(b.label!);
              if (a.label != null) return -1;
              if (b.label != null) return 1;
              return a.order.compareTo(b.order);
            });
            routeStops[route.id] = stops;
          }

          if (routes.isNotEmpty) {
            _selectedRouteId ??= routes.first.id;
          }
        }
      }

      _routes = routes;
      _routeStops..clear()..addAll(routeStops);

      final prefs = await client.get(
        '/notification-preferences',
        token: token,
      ) as Map<String, dynamic>?;

      if (prefs != null && prefs.isNotEmpty) {
        final saved = prefs['selectedStops'] as List?;
        if (saved != null) {
          _selectedStopIds.addAll(saved.cast<String>());
        }
        final distances = prefs['stopDistances'] as Map<String, dynamic>?;
        if (distances != null) {
          for (final e in distances.entries) {
            _stopDistances[e.key] = (e.value as num).toInt();
          }
        }
        if (prefs['scheduleChangeEnabled'] is bool) {
          _scheduleChangeEnabled = prefs['scheduleChangeEnabled'] as bool;
        }
      }

      setState(() => _loading = false);
    } catch (e) {
      setState(() {
        _error = e.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    }
  }

  Future<void> _save() async {
    final token = await _storage.getToken();
    if (token == null) return;

    try {
      final client = ApiClient();
      await client.put(
        '/notification-preferences',
        {
          'selectedStops': _selectedStopIds.toList(),
          'stopDistances': _stopDistances.map((k, v) => MapEntry(k, v)),
          'scheduleChangeEnabled': _scheduleChangeEnabled,
        },
        token: token,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Preferencias guardadas')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error: ${e.toString().replaceFirst('Exception: ', '')}'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.fondoPantalla,
      drawer: _user != null ? AppDrawer(user: _user, currentRoute: '/notification-settings') : null,
      appBar: AppBar(
        backgroundColor: AppColors.verdePrimario,
        foregroundColor: Colors.white,
        title: const Text('Notificaciones'),
      ),
      body: _buildBody(),
    );
  }

  bool _routeHasSelectedStops(String routeId) {
    final stops = _routeStops[routeId] ?? [];
    return stops.any((s) => _selectedStopIds.contains(s.id));
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.cloud_off, size: 48, color: Colors.grey),
            const SizedBox(height: 12),
            Text(_error!, textAlign: TextAlign.center),
            const SizedBox(height: 16),
            ElevatedButton(onPressed: _loadData, child: const Text('Reintentar')),
          ],
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                const Icon(Icons.schedule, color: AppColors.verdePrimario),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Cambios de horario',
                        style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Recibe notificaciones cuando cambie el horario de tu zona o rutas',
                        style: TextStyle(color: Colors.grey.shade600, fontSize: 13),
                      ),
                    ],
                  ),
                ),
                Switch(
                  value: _scheduleChangeEnabled,
                  activeColor: AppColors.verdePrimario,
                  onChanged: (v) {
                    setState(() => _scheduleChangeEnabled = v);
                    if (v) {
                      fcmService?.subscribeToZoneTopic(_user?.zone);
                    } else {
                      fcmService?.unsubscribeFromZoneTopic(_user?.zone);
                    }
                  },
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        const Text(
          'Rutas disponibles',
          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: Colors.black87),
        ),
        const SizedBox(height: 4),
        Text(
          'Selecciona una ruta y elige las paradas donde quieres recibir avisos de proximidad.',
          style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
        ),
        const SizedBox(height: 12),
        if (_routes.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: Center(
                child: Text(
                  'No hay rutas disponibles en tu zona',
                  style: TextStyle(color: Colors.grey),
                ),
              ),
            ),
          )
        else ...[
          DropdownButtonFormField<String>(
            value: _selectedRouteId,
            decoration: InputDecoration(
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
              contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              filled: true,
              fillColor: Colors.white,
            ),
            hint: const Text('Selecciona una ruta'),
            items: _routes.map((r) {
              final hasStops = _routeHasSelectedStops(r.id);
              return DropdownMenuItem<String>(
                value: r.id,
                child: Row(
                  children: [
                    if (hasStops)
                      const Icon(Icons.check_circle, color: AppColors.verdePrimario, size: 18),
                    if (hasStops) const SizedBox(width: 8),
                    Text(
                      r.name,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              );
            }).toList(),
            onChanged: (id) => setState(() => _selectedRouteId = id),
          ),
          if (_selectedRouteId != null) ...[
            const SizedBox(height: 16),
            Text(
              'Paradas de ${_routes.firstWhere((r) => r.id == _selectedRouteId, orElse: () => _routes.first).name}',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                color: Colors.grey.shade800,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Selecciona las paradas cerca de tu casa y configura la distancia de aviso.',
              style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 12),
            if (_currentStops.isEmpty)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Center(
                    child: Text(
                      'Esta ruta no tiene paradas registradas',
                      style: TextStyle(color: Colors.grey),
                    ),
                  ),
                ),
              )
            else
              ..._currentStops.map((stop) => _buildStopCard(stop)),
          ],
          const SizedBox(height: 16),
          ElevatedButton(
            onPressed: _save,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.verdePrimario,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(8),
              ),
            ),
            child: const Text(
              'Guardar preferencias',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildStopCard(RouteStop stop) {
    final selected = _selectedStopIds.contains(stop.id);
    final distance = _stopDistances[stop.id] ?? 500;

    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
      child: Column(
        children: [
          ListTile(
            leading: Icon(
              selected ? Icons.location_on : Icons.location_on_outlined,
              color: selected ? AppColors.verdePrimario : Colors.grey,
            ),
            title: Text(stop.label ?? 'Parada #${stop.order}'),
            subtitle: Text('${stop.latitude.toStringAsFixed(4)}, ${stop.longitude.toStringAsFixed(4)}'),
            trailing: Switch(
              value: selected,
              activeColor: AppColors.verdePrimario,
              onChanged: (v) {
                setState(() {
                  if (v) {
                    _selectedStopIds.add(stop.id);
                    _stopDistances.putIfAbsent(stop.id, () => 500);
                  } else {
                    _selectedStopIds.remove(stop.id);
                    _stopDistances.remove(stop.id);
                  }
                });
              },
            ),
          ),
          if (selected)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    const Icon(Icons.straighten, size: 18, color: Colors.grey),
                    const SizedBox(width: 8),
                    const Text('Distancia: ', style: TextStyle(color: Colors.grey)),
                    const SizedBox(width: 4),
                    ..._distanceOptions.map((d) {
                      final isSelected = distance == d;
                      return Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: ChoiceChip(
                          label: Text('${d}m'),
                          selected: isSelected,
                          selectedColor: AppColors.verdePrimario,
                          labelStyle: TextStyle(
                            color: isSelected ? Colors.white : Colors.grey.shade700,
                            fontSize: 12,
                          ),
                          onSelected: (_) {
                            setState(() => _stopDistances[stop.id] = d);
                          },
                        ),
                      );
                    }),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}
