import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import '../../infrastructure/auth/token_storage.dart';
import '../../infrastructure/http/api_client.dart';
import '../../infrastructure/location_service.dart';
import '../shared/app_colors.dart';

class ReportScreen extends StatefulWidget {
  const ReportScreen({super.key});

  @override
  State<ReportScreen> createState() => _ReportScreenState();
}

class _ReportScreenState extends State<ReportScreen> {
  final _formKey = GlobalKey<FormState>();
  final _descCtrl = TextEditingController();

  LatLng? _userLatLng;
  LatLng? _manualLatLng;
  bool _gettingLocation = false;

  File? _selectedImage;
  final ImagePicker _picker = ImagePicker();

  bool _submitting = false;
  bool _declared = false;

  LatLng? get _location => _userLatLng ?? _manualLatLng;

  @override
  void dispose() {
    _descCtrl.dispose();
    super.dispose();
  }

  Future<void> _getGpsLocation() async {
    setState(() => _gettingLocation = true);
    final position = await LocationService.getCurrentPosition(context);
    if (!mounted) return;
    if (position != null) {
      setState(() {
        _userLatLng = LatLng(position.latitude, position.longitude);
        _gettingLocation = false;
      });
    } else {
      setState(() => _gettingLocation = false);
    }
  }

  void _onMapTapped(LatLng latlng) {
    setState(() {
      _manualLatLng = latlng;
    });
  }

  Future<void> _pickImage(ImageSource source) async {
    final xFile = await _picker.pickImage(source: source, maxWidth: 1024);
    if (xFile != null) {
      setState(() => _selectedImage = File(xFile.path));
    }
  }

  void _removeImage() {
    setState(() => _selectedImage = null);
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_location == null) {
      _showSnackBar(
        'Selecciona una ubicación en el mapa o usa el GPS.',
        Colors.orange,
      );
      return;
    }
    if (_selectedImage == null) {
      _showSnackBar('Toma o selecciona una foto.', Colors.orange);
      return;
    }
    if (!_declared) {
      _showSnackBar(
        'Debes aceptar la declaración jurada para enviar el reporte.',
        Colors.orange,
      );
      return;
    }

    setState(() => _submitting = true);

    try {
      final storage = TokenStorage();
      final token = await storage.getToken();
      final client = ApiClient();

      await client.multipartPost(
        '/reports',
        {
          'latitude': _location!.latitude.toString(),
          'longitude': _location!.longitude.toString(),
          if (_descCtrl.text.trim().isNotEmpty)
            'description': _descCtrl.text.trim(),
        },
        'photo',
        _selectedImage!,
        token: token,
      );

      if (!mounted) return;
      _showSnackBar('Reporte enviado correctamente', AppColors.verdePrimario);
      setState(() {
        _userLatLng = null;
        _manualLatLng = null;
        _selectedImage = null;
        _submitting = false;
        _declared = false;
        _descCtrl.clear();
      });
    } catch (e) {
      if (!mounted) return;
      _showSnackBar(
        'Error al enviar reporte: ${e.toString().replaceFirst('Exception: ', '')}',
        Colors.red,
      );
      setState(() => _submitting = false);
    }
  }

  void _showSnackBar(String message, Color color) {
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(message), backgroundColor: color));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.grey.shade50,
      appBar: AppBar(
        backgroundColor: AppColors.verdeLogin,
        foregroundColor: Colors.white,
        title: const Text('Reportar', style: TextStyle(fontSize: 16)),
        leading: const BackButton(),
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const Icon(
                Icons.add_alert_outlined,
                size: 64,
                color: AppColors.verdeLogin,
              ),
              const SizedBox(height: 12),
              const Text(
                'Reportar un problema',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: AppColors.verdePrimario,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Indica la ubicación en el mapa o usa el GPS',
                style: TextStyle(color: Colors.grey, fontSize: 13),
              ),
              const SizedBox(height: 24),
              Card(
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                elevation: 1,
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: _buildForm(),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildForm() {
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildLocationSection(),
          const SizedBox(height: 20),
          _buildPhotoSection(),
          const SizedBox(height: 20),
          _buildDescriptionSection(),
          const SizedBox(height: 20),
          _buildDeclarationCheckbox(),
          const SizedBox(height: 24),
          _buildSubmitButton(),
        ],
      ),
    );
  }

  Widget _buildLocationSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Ubicación',
          style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 8),
        if (_userLatLng != null)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: AppColors.verdePrimario.withOpacity(0.08),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: AppColors.verdePrimario.withOpacity(0.2),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.check_circle,
                  color: AppColors.verdePrimario,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '${_userLatLng!.latitude.toStringAsFixed(6)}, ${_userLatLng!.longitude.toStringAsFixed(6)}',
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.verdePrimario,
                    ),
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.refresh, size: 18),
                  onPressed: _getGpsLocation,
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                  color: AppColors.verdePrimario,
                ),
              ],
            ),
          ),
        if (_location == null)
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Colors.blue.shade50,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.blue.shade200),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.info_outline, color: Colors.blue.shade600, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Toca el mapa para marcar tu ubicación o presiona el botón verde para usar el GPS',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.blue.shade800,
                      height: 1.3,
                    ),
                  ),
                ),
              ],
            ),
          ),
        const SizedBox(height: 8),
        _buildMap(),
        if (_manualLatLng != null && _userLatLng == null) ...[
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: Colors.blue.shade50,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.blue.shade200),
            ),
            child: Row(
              children: [
                Icon(Icons.touch_app, color: Colors.blue.shade600, size: 18),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    '${_manualLatLng!.latitude.toStringAsFixed(6)}, ${_manualLatLng!.longitude.toStringAsFixed(6)}',
                    style: TextStyle(fontSize: 13, color: Colors.blue.shade800),
                  ),
                ),
              ],
            ),
          ),
        ],
        if (_userLatLng != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(
              'Ubicación obtenida vía GPS',
              style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
            ),
          ),
      ],
    );
  }

  Widget _buildMap() {
    final markers = <Marker>[];
    final center = _location ?? const LatLng(-13.5350, -71.9147);

    if (_location != null) {
      markers.add(
        Marker(
          point: _location!,
          width: 36,
          height: 36,
          child: Container(
            decoration: BoxDecoration(
              color: _userLatLng != null
                  ? AppColors.verdePrimario
                  : Colors.blue,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 3),
              boxShadow: const [
                BoxShadow(
                  color: Colors.black26,
                  blurRadius: 6,
                  offset: Offset(0, 2),
                ),
              ],
            ),
            alignment: Alignment.center,
            child: Icon(
              _userLatLng != null ? Icons.gps_fixed : Icons.person_pin,
              color: Colors.white,
              size: 20,
            ),
          ),
        ),
      );
    }

    return Stack(
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(10),
          child: SizedBox(
            height: 220,
            child: FlutterMap(
              options: MapOptions(
                initialCenter: center,
                initialZoom: 14,
                onTap: (_, latlng) {
                  if (_userLatLng == null) _onMapTapped(latlng);
                },
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.residuos.mobile',
                ),
                if (markers.isNotEmpty) MarkerLayer(markers: markers),
              ],
            ),
          ),
        ),
        if (_userLatLng == null)
          Positioned(
            top: 8,
            right: 8,
            child: CircleAvatar(
              radius: 20,
              backgroundColor: AppColors.verdeLogin,
              child: _gettingLocation
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : IconButton(
                      icon: const Icon(
                        Icons.gps_fixed,
                        size: 18,
                        color: Colors.white,
                      ),
                      onPressed: _getGpsLocation,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                    ),
            ),
          ),
      ],
    );
  }

  Widget _buildPhotoSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Foto',
          style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 8),
        if (_selectedImage != null) ...[
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: Stack(
              children: [
                Image.file(
                  _selectedImage!,
                  height: 180,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
                Positioned(
                  top: 4,
                  right: 4,
                  child: CircleAvatar(
                    radius: 14,
                    backgroundColor: Colors.black54,
                    child: IconButton(
                      icon: const Icon(
                        Icons.close,
                        size: 14,
                        color: Colors.white,
                      ),
                      onPressed: _removeImage,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
        ],
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () => _pickImage(ImageSource.camera),
                icon: const Icon(Icons.camera_alt_outlined, size: 18),
                label: const Text('Tomar foto', style: TextStyle(fontSize: 13)),
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.verdeLogin,
                  side: BorderSide(
                    color: AppColors.verdeLogin.withOpacity(0.4),
                  ),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () => _pickImage(ImageSource.gallery),
                icon: const Icon(Icons.photo_library_outlined, size: 18),
                label: const Text('Galería', style: TextStyle(fontSize: 13)),
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.verdeLogin,
                  side: BorderSide(
                    color: AppColors.verdeLogin.withOpacity(0.4),
                  ),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildDescriptionSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Descripción',
          style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 8),
        TextFormField(
          controller: _descCtrl,
          maxLength: 300,
          maxLines: 4,
          textInputAction: TextInputAction.done,
          decoration: const InputDecoration(
            hintText: 'Describe el problema (opcional)',
            border: OutlineInputBorder(),
            alignLabelWithHint: true,
          ),
        ),
      ],
    );
  }

  Widget _buildDeclarationCheckbox() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
      decoration: BoxDecoration(
        color: Colors.amber.shade50,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.amber.shade200),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Checkbox(
            value: _declared,
            onChanged: _submitting
                ? null
                : (value) {
                    setState(() => _declared = value ?? false);
                  },
            activeColor: AppColors.verdeLogin,
          ),
          Expanded(
            child: Padding(
              // CAMBIO CLAVE: Usamos .only o .fromLTRB para definir márgenes específicos
              padding: const EdgeInsets.only(
                left: 3.0,    // Reducimos el espacio izquierdo para pegarlo al checkbox
                top: 12.0,    // Mantenemos espacio superior
                right: 16.0,   // Mantenemos espacio derecho
                bottom: 12.0, // Mantenemos espacio inferior (para que no esté pegado abajo)
              ),
              child: Text(
                'Declaro que la información es verdadera y corresponden a un hecho real, bajo el Principio de Presunción de Veracidad (Art. IV, numeral 1.7 de la Ley N° 27444).',
                // Mantenemos los estilos anteriores
                textAlign: TextAlign.justify,
                style: const TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                  height: 1.25,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSubmitButton() {
    return ElevatedButton(
      onPressed: (_submitting || !_declared) ? null : _submit,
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
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: Colors.white,
              ),
            )
          : const Text(
              'Realizar reporte',
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
    );
  }
}
