import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import '../../domain/entities/zone.dart';
import '../../domain/utils/distance_utils.dart';
import '../../infrastructure/location_service.dart';
import '../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';
import 'package:latlong2/latlong.dart';
import '../../domain/utils/point_in_polygon.dart';
import '../widgets/zone_map_preview.dart';
import '../widgets/password_strength_indicator.dart';
import 'package:url_launcher/url_launcher.dart';

/// Pantalla de registro de ciudadano en dos pasos.
///
/// **Paso 1:** Datos personales — DNI (con autocomplete vía API Decolecta),
/// nombre, correo electrónico y contraseña con indicador de fortaleza.
///
/// **Paso 2:** Selección de zona de recolección con mapa interactivo.
/// Si el usuario concede permiso de ubicación:
///   1. Se aplica **ray casting** (`findZoneByPoint`) para detectar si el
///      punto GPS cae exactamente dentro de algún polígono GeoJSON.
///   2. Si hay coincidencia exacta → se auto-selecciona y se resalta en el mapa.
///   3. Si no hay coincidencia → se ordenan por distancia al centroide
///      (Haversine) como fallback.
/// Si deniega la ubicación (o el GPS está fuera de todo polígono) se
/// habilita un **autocompletado de barrios** con búsqueda tolerante a
/// errores ortográficos (distancia Levenshtein) para encontrar la zona
/// manualmente. Las zonas también se pueden elegir directamente de la lista.
/// La coordenada se usa solo en el dispositivo y se descarta al salir
/// del paso 2 (cumpliendo Ley N.° 29733 privacidad de datos).
class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _dniCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _confirmPassCtrl = TextEditingController();

  int _step = 0;
  List<Zone> _zones = [];
  List<Zone> _sortedZones = [];
  final Map<String, double> _zoneDistances = {};
  String? _selectedZoneName;
  bool _loadingZones = true;
  bool _submitting = false;
  bool _searchingDni = false;
  bool _isNameAutocompleted = false;
  bool _dniFailed = false;
  bool _obscurePassword = true;
  bool _obscureConfirmPassword = true;
  bool _acceptedTerms = false;
  String? _error;
  bool _locationAttempted = false;
  /// Coordenadas del usuario obtenidas vía GPS. Se descartan al salir del paso 2.
  LatLng? _userLatLng;
  /// Zona detectada exactamente por point-in-polygon; `null` si no hay match.
  Zone? _exactMatchZone;
  /// Mapa de barrio → zona para el autocompletado rápido.
  Map<String, Zone> _barrioToZone = {};
  /// Lista plana de todos los barrios ordenados alfabéticamente.
  List<String> _allBarrios = [];
  /// Barrio seleccionado por el usuario en el autocomplete (sin GPS).
  String? _selectedBarrio;

  @override
  void initState() {
    super.initState();
    _loadZones();
    // Escucha cambios en la contraseña para actualizar el indicador en vivo
    _passCtrl.addListener(() => setState(() {}));
    // Escucha cambios en el DNI para consulta automática al llegar a 8 dígitos
    _dniCtrl.addListener(_onDniChanged);
  }

  @override
  void dispose() {
    _dniCtrl.dispose();
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    _confirmPassCtrl.dispose();
    super.dispose();
  }

  /// Carga la lista de zonas desde el backend.
  /// Por defecto las ordena por número (orden numérico).
  Future<void> _loadZones() async {
    try {
      final zones = await ServiceLocator.getZones();
      if (!mounted) return;
      // Construye el mapa barrio → zona y la lista plana para el autocomplete
      final barrioToZone = <String, Zone>{};
      for (final zone in zones) {
        for (final n in zone.neighborhoods) {
          barrioToZone[n] = zone;
        }
      }
      setState(() {
        _zones = zones;
        _barrioToZone = barrioToZone;
        _allBarrios = barrioToZone.keys.toList()..sort();
        _loadingZones = false;
        _sortedZones = List.from(zones)
          ..sort((a, b) => a.number.compareTo(b.number));
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'No se pudieron cargar las zonas: ${e.toString().replaceFirst('Exception: ', '')}';
        _loadingZones = false;
      });
    }
  }

  /// Cuando el DNI llega a 8 dígitos numéricos, consulta automáticamente
  /// la API Decolecta para autocompletar el nombre.
  void _onDniChanged() {
    final dni = _dniCtrl.text.trim();
    if (dni.length == 8 && int.tryParse(dni) != null) {
      _searchDni(dni);
    }
  }

  /// Consulta el DNI a la API y autocompleta el nombre si hay respuesta.
  /// Si falla, habilita el campo de nombre para ingreso manual.
  Future<void> _searchDni(String dni) async {
    if (_searchingDni) return;
    setState(() {
      _searchingDni = true;
      _error = null;
      _isNameAutocompleted = false;
      _dniFailed = false;
    });

    try {
      final result = await ServiceLocator.queryDni(dni);
      if (mounted) {
        setState(() {
          _nameCtrl.text = result['nombreCompleto'] ?? '';
          _isNameAutocompleted = _nameCtrl.text.isNotEmpty;
          _searchingDni = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _dniFailed = true;
          _isNameAutocompleted = false;
          _searchingDni = false;
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                'No se pudo autocompletar el nombre. '
                'Ingrésalo manualmente.',
              ),
              backgroundColor: Colors.orange,
            ),
          );
        });
      }
    }
  }

  /// Avanza al paso 2. Si no se ha intentado la geolocalización antes,
  /// solicita la ubicación. Si el usuario concede, almacena la coordenada
  /// como `_userLatLng` e intenta detectar la zona exacta mediante
  /// `_determineExactZone` (point-in-polygon). Si deniega o no hay GPS,
  /// fuerza un rebuild para mostrar el mensaje informativo.
  Future<void> _enterStep2() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _step = 1);

    if (_locationAttempted) return;
    _locationAttempted = true;

    final position = await LocationService.getCurrentPosition(context);
    if (!mounted) return;

    if (position != null) {
      _userLatLng = LatLng(position.latitude, position.longitude);
      _determineExactZone(position);
      return;
    }

    setState(() {});
  }

  /// Reintenta obtener la ubicación desde el paso 2 sin volver al paso 1.
  /// Útil cuando el usuario denegó el permiso inicialmente y luego cambia
  /// de opinión. Resetea `_locationAttempted` para forzar una nueva solicitud.
  Future<void> _retryLocation() async {
    _locationAttempted = false;
    final position = await LocationService.getCurrentPosition(context);
    if (!mounted) return;

    if (position != null) {
      _userLatLng = LatLng(position.latitude, position.longitude);
      _determineExactZone(position);
    } else {
      setState(() => _locationAttempted = true);
    }
  }

  /// Distancia Levenshtein entre dos cadenas. Permite sugerir barrios aunque
  /// el usuario cometa errores ortográficos (ej. "San Sebastian" → "San Seb").
  int _levenshtein(String a, String b) {
    if (a.length < b.length) {
      final tmp = a; a = b; b = tmp;
    }
    var prev = List.generate(b.length + 1, (i) => i);
    var curr = List.filled(b.length + 1, 0);
    for (int i = 0; i < a.length; i++) {
      curr[0] = i + 1;
      for (int j = 0; j < b.length; j++) {
        final cost = a[i] == b[j] ? 0 : 1;
        curr[j + 1] = [
          curr[j] + 1,
          prev[j + 1] + 1,
          prev[j] + cost,
        ].reduce((a, b) => a < b ? a : b);
      }
      final tmp = prev; prev = curr; curr = tmp;
    }
    return prev[b.length];
  }

  /// Filtra y ordena barrios según el texto ingresado, con tolerancia a errores.
  ///
  /// Niveles de matching:
  ///   1. Contiene el texto (case-insensitive)
  ///   2. Cada palabra del query aparece en alguna palabra del barrio
  ///   3. Distancia Levenshtein ≤ 2
  ///   4. Distancia Levenshtein ≤ 3
  /// Si no hay resultados retorna lista vacía.
  List<String> _filterBarrios(String query) {
    if (query.isEmpty) return [];
    final q = query.toLowerCase().trim();

    // Nivel 1: contains simple
    var results = _allBarrios
        .where((b) => b.toLowerCase().contains(q))
        .toList();
    if (results.isNotEmpty) return results;

    // Nivel 2: coincidencia por palabras (ej. "san se" → "San Sebastian")
    final qWords = q.split(RegExp(r'\s+'));
    results = _allBarrios.where((b) {
      final bWords = b.toLowerCase().split(RegExp(r'\s+'));
      return qWords.every((qw) => bWords.any((bw) => bw.contains(qw)));
    }).toList();
    if (results.isNotEmpty) return results;

    // Nivel 3: Levenshtein ≤ 2
    results = _allBarrios
        .where((b) => _levenshtein(q, b.toLowerCase()) <= 2)
        .toList();
    if (results.isNotEmpty) return results;

    // Nivel 4: Levenshtein ≤ 3
    return _allBarrios
        .where((b) => _levenshtein(q, b.toLowerCase()) <= 3)
        .toList();
  }

  /// Cuando el usuario selecciona un barrio del autocomplete, encuentra la
  /// zona correspondiente y la auto-selecciona, reseteando el orden de la
  /// lista a numérico. Si se limpia el campo (string vacío), solo resetea
  /// el barrio seleccionado sin cambiar la zona.
  void _onBarrioSelected(String barrio) {
    if (barrio.isEmpty) {
      setState(() => _selectedBarrio = null);
      return;
    }
    final zone = _barrioToZone[barrio];
    if (zone == null) return;
    setState(() {
      _selectedBarrio = barrio;
      _selectedZoneName = zone.name;
      _sortedZones = List.from(_zones)
        ..sort((a, b) => a.number.compareTo(b.number));
    });
  }

  /// Ordena las zonas por distancia Haversine al centroide (fallback cuando
  /// point-in-polygon no encuentra una zona contenedora). La coordenada del
  /// usuario NO se envía al servidor, solo se usa localmente para ordenar
  /// la lista y se descarta al salir del paso 2.
  void _sortZonesByProximity(Position position) {
    final userLat = position.latitude;
    final userLng = position.longitude;

    _zoneDistances.clear();
    for (final zone in _zones) {
      final c = zone.centroid;
      if (c != null) {
        _zoneDistances[zone.name] = haversine(userLat, userLng, c.$1, c.$2);
      }
    }

    setState(() {
      _sortedZones = List.from(_zones)
        ..sort((a, b) {
          final da = _zoneDistances[a.name] ?? double.infinity;
          final db = _zoneDistances[b.name] ?? double.infinity;
          return da.compareTo(db);
        });
      if (_sortedZones.isNotEmpty) {
        _selectedZoneName ??= _sortedZones.first.name;
      }
    });
  }

  /// Intenta determinar la zona exacta del usuario mediante point-in-polygon.
  /// Si el punto GPS cae dentro de un polígono, auto-selecciona esa zona.
  /// Si no hay coincidencia, limpia `_exactMatchZone` y delega en
  /// `_sortZonesByProximity` (orden por centroide) como fallback.
  void _determineExactZone(Position position) {
    final zone = findZoneByPoint(
      _zones,
      position.latitude,
      position.longitude,
    );

    if (zone != null) {
      setState(() {
        _exactMatchZone = zone;
        _selectedZoneName = zone.name;
      });
    } else {
      setState(() => _exactMatchZone = null);
      _sortZonesByProximity(position);
    }
  }

  /// Envía los datos de registro al backend.
  /// En caso de error por correo duplicado, muestra enlace para iniciar sesión.
  Future<void> _register() async {
    if (_selectedZoneName == null) {
      setState(() => _error = 'Selecciona tu zona de recolección.');
      return;
    }

    setState(() {
      _submitting = true;
      _error = null;
    });

    try {
      await ServiceLocator.registerUser(
        name: _nameCtrl.text.trim(),
        email: _emailCtrl.text.trim(),
        password: _passCtrl.text,
        zone: _selectedZoneName,
        dni: _dniCtrl.text.trim(),
      );

      if (!mounted) return;
      Navigator.pushNamedAndRemoveUntil(context, '/dashboard', (r) => false);
    } catch (e) {
      if (!mounted) return;
      final msg = e.toString().replaceFirst('Exception: ', '');

      setState(() {
        _error = msg;
        _submitting = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey.shade50,
      appBar: AppBar(
        backgroundColor: AppColors.verdeLogin,
        foregroundColor: Colors.white,
        title: Text(
          _step == 0 ? 'Registro de Ciudadano' : 'Selecciona tu zona',
          style: const TextStyle(fontSize: 16),
        ),
        leading: _step == 1
            ? IconButton(
                icon: const Icon(Icons.arrow_back),
                onPressed: () {
                  setState(() {
                    _step = 0;
                    _error = null;
                    _exactMatchZone = null;
                    _userLatLng = null;
                    _locationAttempted = false;
                  });
                },
              )
            : const BackButton(),
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              Icon(
                _step == 0 ? Icons.person_add_alt_1_outlined : Icons.map_outlined,
                size: 64,
                color: AppColors.verdeLogin,
              ),
              const SizedBox(height: 12),
              Text(
                'Paso ${_step + 1} de 2',
                style: const TextStyle(color: Colors.grey, fontSize: 12),
              ),
              const SizedBox(height: 4),
              Text(
                _step == 0
                    ? 'Tus datos personales'
                    : 'Elige tu zona de recolección',
                style: const TextStyle(color: Colors.grey, fontSize: 13),
              ),
              const SizedBox(height: 24),
              Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                elevation: 1,
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: _step == 0 ? _buildStep1() : _buildStep2(),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Paso 1: formulario con DNI (autocompleta nombre), correo y contraseña.
  Widget _buildStep1() {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_error != null) _buildErrorWidget(),

          // DNI — Al escribir 8 dígitos consulta automáticamente la API
          TextFormField(
            controller: _dniCtrl,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.next,
            maxLength: 8,
            buildCounter: (_, {required currentLength, required isFocused, maxLength}) => null,
            decoration: InputDecoration(
              labelText: 'DNI',
              prefixIcon: const Icon(Icons.badge_outlined),
              border: const OutlineInputBorder(),
              suffixIcon: _searchingDni
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: Padding(
                        padding: EdgeInsets.all(12),
                        child: CircularProgressIndicator(strokeWidth: 2, color: AppColors.verdeLogin),
                      ),
                    )
                  : IconButton(
                      icon: const Icon(Icons.search),
                      onPressed: () {
                        final dni = _dniCtrl.text.trim();
                        if (dni.length == 8 && int.tryParse(dni) != null) {
                          _searchDni(dni);
                        } else {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Ingresa un DNI válido de 8 dígitos')),
                          );
                        }
                      },
                      tooltip: 'Buscar DNI',
                    ),
            ),
            validator: (v) {
              if (v == null || v.trim().isEmpty) return 'Ingresa tu DNI.';
              if (v.trim().length != 8 || int.tryParse(v) == null) {
                return 'Debe ser un DNI válido de 8 dígitos.';
              }
              return null;
            },
          ),
          const SizedBox(height: 14),

          // Nombre — readonly si se autocompletó, editable si falló la API
          TextFormField(
            controller: _nameCtrl,
            textInputAction: TextInputAction.next,
            readOnly: _isNameAutocompleted,
            decoration: InputDecoration(
              labelText: 'Nombre Completo',
              prefixIcon: const Icon(Icons.person_outline),
              border: const OutlineInputBorder(),
              helperText: _isNameAutocompleted
                  ? 'Autocompletado con RENIEC'
                  : _dniFailed
                      ? 'Ingresa tu nombre manualmente'
                      : 'Se autocompletará al escribir el DNI',
              helperStyle: TextStyle(
                color: _isNameAutocompleted
                    ? AppColors.verdePrimario
                    : _dniFailed
                        ? Colors.orange
                        : Colors.grey,
              ),
            ),
            validator: (v) => v == null || v.trim().isEmpty ? 'Ingresa tu nombre.' : null,
          ),
          const SizedBox(height: 14),

          // Correo electrónico
          TextFormField(
            controller: _emailCtrl,
            keyboardType: TextInputType.emailAddress,
            textInputAction: TextInputAction.next,
            decoration: const InputDecoration(
              labelText: 'Correo electrónico',
              prefixIcon: Icon(Icons.email_outlined),
              border: OutlineInputBorder(),
            ),
            validator: (v) {
              if (v == null || v.trim().isEmpty) return 'Ingresa tu correo.';
              if (!RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$').hasMatch(v.trim())) {
                return 'Ingresa un correo electrónico válido.';
              }
              return null;
            },
          ),
          const SizedBox(height: 14),

          // Contraseña (mín. 8 caracteres) con visibilidad alternable
          TextFormField(
            controller: _passCtrl,
            obscureText: _obscurePassword,
            textInputAction: TextInputAction.next,
            decoration: InputDecoration(
              labelText: 'Contraseña (mín. 8 caracteres)',
              prefixIcon: const Icon(Icons.lock_outline),
              border: const OutlineInputBorder(),
              suffixIcon: IconButton(
                icon: Icon(
                  _obscurePassword ? Icons.visibility_off : Icons.visibility,
                ),
                onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
              ),
            ),
            validator: (v) {
              if (v == null || v.isEmpty) return 'Ingresa tu contraseña.';
              if (v.length < 8) return 'Debe tener al menos 8 caracteres.';
              return null;
            },
          ),
          const SizedBox(height: 14),

          // Confirmar contraseña con visibilidad alternable
          TextFormField(
            controller: _confirmPassCtrl,
            obscureText: _obscureConfirmPassword,
            textInputAction: TextInputAction.done,
            onFieldSubmitted: (_) => _enterStep2(),
            decoration: InputDecoration(
              labelText: 'Confirmar contraseña',
              prefixIcon: const Icon(Icons.lock_outline),
              border: const OutlineInputBorder(),
              suffixIcon: IconButton(
                icon: Icon(
                  _obscureConfirmPassword ? Icons.visibility_off : Icons.visibility,
                ),
                onPressed: () => setState(
                    () => _obscureConfirmPassword = !_obscureConfirmPassword),
              ),
            ),
            validator: (v) {
              if (v == null || v.isEmpty) return 'Confirma tu contraseña.';
              if (v != _passCtrl.text) return 'Las contraseñas no coinciden.';
              return null;
            },
          ),
          PasswordStrengthIndicator(password: _passCtrl.text),
          const SizedBox(height: 8),

          // Términos y condiciones
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Checkbox(
                  value: _acceptedTerms,
                  onChanged: (v) => setState(() => _acceptedTerms = v ?? false),
                  activeColor: AppColors.verdeLogin,
                  materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: RichText(
                    textScaler: MediaQuery.textScalerOf(context),
                    text: TextSpan(
                      style: TextStyle(
                        fontSize: 12,
                        color: Colors.grey.shade700,
                        height: 1.4,
                      ),
                      children: [
                        const TextSpan(
                          text: 'He leído y acepto los ',
                        ),
                        WidgetSpan(
                          alignment: PlaceholderAlignment.baseline,
                          baseline: TextBaseline.alphabetic,
                          child: GestureDetector(
                            onTap: () => launchUrl(
                              Uri.parse(
                                  'https://residuos-san-sebastian-orpin.vercel.app/privacy'),
                              mode: LaunchMode.externalApplication,
                            ),
                            child: const Text(
                              'Términos y Condiciones',
                              style: TextStyle(
                                fontSize: 12,
                                color: Colors.blue,
                                decoration: TextDecoration.underline,
                              ),
                            ),
                          ),
                        ),
                        const TextSpan(
                          text:
                              '. Autorizo la consulta de mi DNI a través de la API de Decolecta para validar mis datos personales, conforme a la Ley de Protección de Datos Personales (Ley N.° 29733).',
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),

          ElevatedButton(
            onPressed: _acceptedTerms ? _enterStep2 : null,
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.verdeLogin,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
            ),
            child: const Text(
              'Siguiente',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(height: 16),
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text(
              '¿Ya tienes cuenta? Inicia sesión aquí',
              style: TextStyle(
                color: AppColors.verdeLogin,
                fontWeight: FontWeight.bold,
                fontSize: 13,
              ),
            ),
          ),
        ],
      ),
    );
  }

  /// Paso 2: selección de zona con mapa interactivo y lista ordenada.
  /// Arriba se muestra un `ZoneMapPreview` con los polígonos de todas las
  /// zonas y un marcador de la ubicación del usuario (si hay GPS).
  /// Si `_exactMatchZone` no es nulo se auto-selecciona y se muestra un
  /// mensaje verde; si no hay ubicación se muestra un aviso ambar; si hay
  /// GPS pero sin match exacto se muestra un aviso azul informativo.
  /// La coordenada se descarta al salir de este paso.
  Widget _buildStep2() {
    if (_loadingZones) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.all(32),
          child: CircularProgressIndicator(color: AppColors.verdeLogin),
        ),
      );
    }

    final showDistances = _zoneDistances.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_error != null) _buildErrorWidget(),

        // Si el error es por correo duplicado, muestra enlace a login
        if (_error?.toLowerCase().contains('ya está registrado') == true ||
            _error?.toLowerCase().contains('already registered') == true ||
            _error?.toLowerCase().contains('duplicate') == true)
          Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: TextButton(
              onPressed: () => Navigator.pushReplacementNamed(context, '/login'),
              child: const Text(
                'Iniciar sesión aquí',
                style: TextStyle(
                  color: AppColors.verdeLogin,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ),

        // Mapa de previsualización con polígonos de zonas
        if (_zones.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: ZoneMapPreview(
              zones: _zones,
              selectedZoneName: _selectedZoneName,
              userPosition: _userLatLng,
              onZoneTapped: (latlng) {
                final zone = findZoneByPoint(
                  _zones,
                  latlng.latitude,
                  latlng.longitude,
                );
                if (zone != null) {
                  setState(() => _selectedZoneName = zone.name);
                }
              },
            ),
          ),

        // Mensaje contextual según resultado de ubicación
        if (_exactMatchZone != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppColors.verdePrimario.withOpacity(0.08),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppColors.verdePrimario.withOpacity(0.2)),
            ),
            child: Row(
              children: [
                Icon(Icons.check_circle, color: AppColors.verdePrimario, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Según tu ubicación, tu zona es: ${_exactMatchZone!.name}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: AppColors.verdePrimario,
                    ),
                  ),
                ),
              ],
            ),
          )
        else if (_locationAttempted && _userLatLng == null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Colors.amber.shade50,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.amber.shade200),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.location_off, color: Colors.amber.shade700, size: 20),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Activa tu ubicación para una recomendación más precisa.',
                        style: TextStyle(fontSize: 13, color: Colors.amber.shade800),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton.icon(
                    onPressed: _retryLocation,
                    icon: const Icon(Icons.refresh, size: 16),
                    label: const Text('Reintentar ubicación', style: TextStyle(fontSize: 12)),
                    style: TextButton.styleFrom(
                      foregroundColor: Colors.amber.shade800,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                    ),
                  ),
                ),
              ],
            ),
          )
        else if (_locationAttempted && _userLatLng != null && _exactMatchZone == null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Colors.blue.shade50,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.blue.shade200),
            ),
            child: Row(
              children: [
                Icon(Icons.info_outline, color: Colors.blue.shade600, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'No estás dentro de una zona delimitada. '
                    'Elige la más cercana de la lista.',
                    style: TextStyle(fontSize: 13, color: Colors.blue.shade800),
                  ),
                ),
              ],
            ),
          ),

        // Autocompletado de barrios (solo si no hay match exacto por GPS).
        // Se muestra cuando: GPS denegado O GPS fuera de todo polígono.
        if (_exactMatchZone == null && _allBarrios.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Autocomplete<String>(
              optionsBuilder: (textEditingValue) {
                if (textEditingValue.text.isEmpty) return [];
                return _filterBarrios(textEditingValue.text);
              },
              onSelected: _onBarrioSelected,
              fieldViewBuilder: (context, controller, focusNode, onSubmit) {
                return TextFormField(
                  controller: controller,
                  focusNode: focusNode,
                  decoration: InputDecoration(
                    labelText: 'Busca tu barrio',
                    hintText: 'Ej: San Sebastian, Kari Grande...',
                    prefixIcon: const Icon(Icons.search),
                    border: const OutlineInputBorder(),
                    suffixIcon: _selectedBarrio != null
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () {
                              controller.clear();
                              _onBarrioSelected('');
                            },
                          )
                        : null,
                  ),
                );
              },
              displayStringForOption: (barrio) => barrio,
              optionsViewBuilder: (context, onSelected, options) {
                return Align(
                  alignment: Alignment.topLeft,
                  child: Container(
                    constraints: const BoxConstraints(maxHeight: 200),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: Colors.grey.shade300),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.1),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: ListView.separated(
                      padding: EdgeInsets.zero,
                      shrinkWrap: true,
                      itemCount: options.length,
                      separatorBuilder: (_, __) => const Divider(height: 1),
                      itemBuilder: (_, i) {
                        final barrio = options.elementAt(i);
                        final zone = _barrioToZone[barrio];
                        return ListTile(
                          dense: true,
                          leading: Icon(Icons.location_on_outlined,
                              size: 18, color: Colors.grey.shade600),
                          title: Text(barrio, style: const TextStyle(fontSize: 14)),
                          subtitle: zone != null
                              ? Text(zone.name,
                                  style: TextStyle(
                                      fontSize: 11, color: Colors.grey.shade500))
                              : null,
                          onTap: () => onSelected(barrio),
                        );
                      },
                    ),
                  ),
                );
              },
            ),
          ),

        // Lista de zonas con radio buttons. Ordenada por cercanía o número.
        Container(
          constraints: const BoxConstraints(maxHeight: 320),
          decoration: BoxDecoration(
            border: Border.all(color: Colors.grey.shade300),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Scrollbar(
            child: ListView.separated(
              shrinkWrap: true,
              padding: const EdgeInsets.symmetric(vertical: 4),
              itemCount: _sortedZones.length,
              separatorBuilder: (_, __) => const Divider(height: 1, indent: 16),
              itemBuilder: (_, i) {
                final zone = _sortedZones[i];
                final isSelected = _selectedZoneName == zone.name;
                final dist = _zoneDistances[zone.name];
                final showDist = showDistances && dist != null && dist < 20;

                return InkWell(
                  onTap: () => setState(() => _selectedZoneName = zone.name),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    child: Row(
                      children: [
                        Radio<String>(
                          value: zone.name,
                          groupValue: _selectedZoneName,
                          onChanged: (v) => setState(() => _selectedZoneName = v),
                          activeColor: AppColors.verdeLogin,
                          materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                zone.name,
                                style: TextStyle(
                                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                                  fontSize: 14,
                                ),
                              ),
                              Text(
                                '${zone.collectionDays} • ${zone.collectionTime}',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: Colors.grey.shade600,
                                ),
                              ),
                            ],
                          ),
                        ),
                        // Badge de distancia para zonas cercanas
                        if (showDist)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: AppColors.verdeLogin.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              '${dist.toStringAsFixed(1)} km',
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                                color: AppColors.verdePrimario,
                              ),
                            ),
                          ),
                        // Badge "Más cercana" para la primera de la lista
                        if (i == 0 && showDistances)
                          Container(
                            margin: const EdgeInsets.only(left: 4),
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: Colors.amber.shade100,
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: const Text(
                              'Más cercana',
                              style: TextStyle(fontSize: 9, fontWeight: FontWeight.bold),
                            ),
                          ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        const SizedBox(height: 24),

        ElevatedButton(
          onPressed: _submitting ? null : _register,
          style: ElevatedButton.styleFrom(
            backgroundColor: AppColors.verdeLogin,
            foregroundColor: Colors.white,
            padding: const EdgeInsets.symmetric(vertical: 14),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
          ),
          child: _submitting
              ? const SizedBox(
                  height: 18,
                  width: 18,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                )
              : const Text(
                  'Crear cuenta',
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
        ),
      ],
    );
  }

  /// Widget de error con estilo consistente (fondo rojo claro, borde rojo).
  Widget _buildErrorWidget() {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.red.shade50,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.red.shade200),
      ),
      child: Text(
        _error!,
        style: TextStyle(color: Colors.red.shade700, fontSize: 13),
      ),
    );
  }
}
