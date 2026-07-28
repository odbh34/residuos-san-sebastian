import 'package:flutter/material.dart';
import '../shared/app_colors.dart';

class PrivacyPolicyScreen extends StatelessWidget {
  const PrivacyPolicyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Política de Privacidad'),
        backgroundColor: AppColors.verdePrimario,
      ),
      body: const SingleChildScrollView(
        padding: EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Protección de Datos Personales',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            SizedBox(height: 12),
            Text(
              'En cumplimiento de la Ley N.° 29733 — Ley de Protección de '
              'Datos Personales y su Reglamento, informamos lo siguiente:',
            ),
            SizedBox(height: 16),
            _Section(
              title: '1. Datos recopilados',
              content:
                  'La aplicación recolecta coordenadas geográficas (latitud y '
                  'longitud) del dispositivo móvil del operador municipal '
                  'únicamente durante el desarrollo de rutas de recolección de '
                  'residuos sólidos.',
            ),
            _Section(
              title: '2. Finalidad',
              content:
                  'Los datos de ubicación se utilizan exclusivamente para:\n'
                  '• Monitorear en tiempo real la posición del vehículo durante '
                  'el servicio.\n'
                  '• Generar reportes históricos de rutas recorridas para '
                  'auditoría operativa municipal.\n'
                  '• Notificar al operador y al administrador sobre desvíos o '
                  'retrasos en la ruta programada.',
            ),
            _Section(
              title: '3. Identificación del vehículo, no del operador',
              content:
                  'Las coordenadas transmitidas identifican la posición del '
                  'vehículo municipal asignado a la ruta, no la ubicación '
                  'personal del operador. No se recopila información '
              'biométrica, de salud, ni de geolocalización fuera del horario '
              'de servicio.',
            ),
            _Section(
              title: '4. Seguridad de la transmisión',
              content:
                  'Toda comunicación de datos de ubicación se realiza a través '
                  'de canales cifrados (WSS — WebSocket Secure) y se almacena '
                  'en servidores con medidas de seguridad físicas y lógicas '
                  'conforme a la normativa aplicable.',
            ),
            _Section(
              title: '5. Conservación y eliminación',
              content:
                  'Los datos de ubicación se conservan por el tiempo necesario '
                  'para fines de auditoría operativa. El titular puede solicitar '
                  'la eliminación de sus datos mediante comunicación formal a '
                  'la municipalidad.',
            ),
            _Section(
              title: '6. Derechos del titular',
              content:
                  'De conformidad con la Ley N.° 29733, usted tiene derecho a '
                  'acceder, rectificar, cancelar y oponerse al tratamiento de '
                  'sus datos personales (derechos ARCO). Para ejercerlos, '
                  'presente una solicitud ante la Oficina de Atención al '
                  'Ciudadano de la Municipalidad Distrital de San Sebastián.',
            ),
            _Section(
              title: '7. Contacto',
              content:
                  'Municipalidad Distrital de San Sebastián\n'
                  'Oficina de Tecnologías de la Información\n'
                  'Correo: ti@munisansebastian.gob.pe\n'
                  'Teléfono: (084) 123456',
            ),
            SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}

class _Section extends StatelessWidget {
  final String title;
  final String content;

  const _Section({required this.title, required this.content});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            content,
            style: const TextStyle(fontSize: 14, height: 1.5),
          ),
        ],
      ),
    );
  }
}
