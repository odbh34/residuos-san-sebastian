import 'package:flutter/material.dart';
import '../../../domain/entities/zone.dart';
import '../../../infrastructure/service_locator.dart';
import '../shared/app_colors.dart';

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

  List<Zone> _zones = [];
  String? _selectedZoneId;
  bool _loadingZones = true;
  bool _submitting = false;
  bool _searchingDni = false;
  String? _error;
  bool _isNameAutocompleted = false;

  @override
  void initState() {
    super.initState();
    _loadZones();
  }

  @override
  void dispose() {
    _dniCtrl.dispose();
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadZones() async {
    try {
      final zones = await ServiceLocator.getZones();
      setState(() {
        _zones = zones;
        _loadingZones = false;
      });
    } catch (e) {
      setState(() {
        _error = 'No se pudieron cargar las zonas: ${e.toString().replaceFirst('Exception: ', '')}';
        _loadingZones = false;
      });
    }
  }

  Future<void> _searchDni() async {
    final dni = _dniCtrl.text.trim();
    if (dni.length != 8 || int.tryParse(dni) == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('El DNI debe tener exactamente 8 dígitos')),
      );
      return;
    }

    setState(() {
      _searchingDni = true;
      _error = null;
      _isNameAutocompleted = false;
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
          _error = 'No se pudo consultar el DNI: ${e.toString().replaceFirst('Exception: ', '')}';
          _searchingDni = false;
        });
      }
    }
  }

  Future<void> _register() async {
    if (!_formKey.currentState!.validate()) return;

    if (_selectedZoneId == null) {
      setState(() => _error = 'Por favor, selecciona tu zona.');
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
        zone: _selectedZoneId,
        dni: _dniCtrl.text.trim(),
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('¡Registro exitoso!'),
            backgroundColor: AppColors.verdePrimario,
          ),
        );
        Navigator.pushNamedAndRemoveUntil(context, '/', (r) => false);
      }
    } catch (e) {
      setState(() {
        _error = e.toString().replaceFirst('Exception: ', '');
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
        title: const Text('Registro de Ciudadano', style: TextStyle(fontSize: 16)),
        leading: const BackButton(),
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const Icon(Icons.person_add_alt_1_outlined, size: 64, color: AppColors.verdeLogin),
              const SizedBox(height: 12),
              const Text(
                'Crea tu cuenta de ciudadano',
                style: TextStyle(color: Colors.grey, fontSize: 13),
              ),
              const SizedBox(height: 24),
              Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                elevation: 1,
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (_error != null) _buildErrorWidget(),
                        
                        // Campo DNI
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
                                    onPressed: _searchDni,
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

                        // Campo Nombre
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
                                : 'Ingresa tu nombre si no se autocompleta.',
                            helperStyle: TextStyle(
                              color: _isNameAutocompleted ? AppColors.verdePrimario : Colors.grey,
                            ),
                          ),
                          validator: (v) => v == null || v.trim().isEmpty ? 'Ingresa tu nombre.' : null,
                        ),
                        const SizedBox(height: 14),

                        // Campo Correo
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

                        // Campo Contraseña
                        TextFormField(
                          controller: _passCtrl,
                          obscureText: true,
                          textInputAction: TextInputAction.next,
                          decoration: const InputDecoration(
                            labelText: 'Contraseña (mín. 6 caracteres)',
                            prefixIcon: Icon(Icons.lock_outline),
                            border: OutlineInputBorder(),
                          ),
                          validator: (v) {
                            if (v == null || v.isEmpty) return 'Ingresa tu contraseña.';
                            if (v.length < 6) return 'Debe tener al menos 6 caracteres.';
                            return null;
                          },
                        ),
                        const SizedBox(height: 14),

                        // Campo Zona residencial
                        _loadingZones
                            ? const Center(
                                child: Padding(
                                  padding: EdgeInsets.symmetric(vertical: 8.0),
                                  child: CircularProgressIndicator(color: AppColors.verdeLogin),
                                ),
                              )
                            : DropdownButtonFormField<String>(
                                value: _selectedZoneId,
                                decoration: const InputDecoration(
                                  labelText: 'Zona residencial',
                                  prefixIcon: Icon(Icons.map_outlined),
                                  border: OutlineInputBorder(),
                                ),
                                items: _zones.map((zone) {
                                  return DropdownMenuItem<String>(
                                    value: zone.name, // El backend requiere el código de zona (ej: 'Z01', 'HU-02' o el nombre)
                                    child: Text(zone.name),
                                  );
                                }).toList(),
                                onChanged: (val) {
                                  setState(() => _selectedZoneId = val);
                                },
                                validator: (v) => v == null ? 'Selecciona tu zona.' : null,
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
                                  'Registrarme',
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
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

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
