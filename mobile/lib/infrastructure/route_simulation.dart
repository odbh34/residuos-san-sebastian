import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:latlong2/latlong.dart';
import '../domain/entities/route_stop.dart';
import '../domain/utils/distance_utils.dart';

enum _SimStatus { idle, running, completed }

class SimulationUpdate {
  final double currentLat;
  final double currentLng;
  final int nextStopOrder;
  final double distanceKm;
  final double etaMinutes;

  const SimulationUpdate({
    required this.currentLat,
    required this.currentLng,
    required this.nextStopOrder,
    required this.distanceKm,
    required this.etaMinutes,
  });
}

class RouteSimulation {
  static final RouteSimulation instance = RouteSimulation._();
  RouteSimulation._();

  Timer? _timer;
  DateTime? _startTime;
  List<LatLng> _points = [];
  List<int> _stopOrders = [];
  List<double> _cumulativeDist = [];
  double _totalDist = 0;
  void Function(double lat, double lng)? _onSavePosition;

  final positionNotifier = ValueNotifier<LatLng?>(null);
  final updateNotifier = ValueNotifier<SimulationUpdate?>(null);
  final statusNotifier = ValueNotifier<_SimStatus>(_SimStatus.idle);

  bool get isRunning => statusNotifier.value == _SimStatus.running;
  bool get isCompleted => statusNotifier.value == _SimStatus.completed;
  LatLng? get position => positionNotifier.value;

  void start(List<RouteStop> stops, {void Function(double lat, double lng)? onSavePosition}) {
    stop();
    _onSavePosition = onSavePosition;

    _points = stops.map((s) => LatLng(s.latitude, s.longitude)).toList();
    _stopOrders = stops.map((s) => s.order).toList();
    _cumulativeDist = [0];
    for (int i = 1; i < _points.length; i++) {
      final d = haversine(
        _points[i - 1].latitude, _points[i - 1].longitude,
        _points[i].latitude, _points[i].longitude,
      );
      _cumulativeDist.add(_cumulativeDist.last + d);
    }
    _totalDist = _cumulativeDist.isEmpty ? 0 : _cumulativeDist.last;

    if (_points.isEmpty) return;

    _startTime = DateTime.now();
    statusNotifier.value = _SimStatus.running;
    positionNotifier.value = _points.first;
    _emitUpdate(0);

    _timer = Timer.periodic(const Duration(milliseconds: 2000), _onTick);
  }

  void _onTick(Timer _) {
    if (_totalDist <= 0) return;
    final elapsed = DateTime.now().difference(_startTime!).inMilliseconds / 1000.0;
    final traveled = elapsed * (40.0 / 3600.0);

    if (traveled >= _totalDist) {
      final last = _points.last;
      positionNotifier.value = last;
      _emitUpdate(_totalDist);
      _onSavePosition?.call(last.latitude, last.longitude);
      statusNotifier.value = _SimStatus.completed;
      stop();
      return;
    }

    int segIdx = 0;
    for (int i = 1; i < _cumulativeDist.length; i++) {
      if (traveled <= _cumulativeDist[i]) {
        segIdx = i - 1;
        break;
      }
    }

    final segStart = _cumulativeDist[segIdx];
    final segEnd = _cumulativeDist[segIdx + 1];
    final segLen = segEnd - segStart;
    final frac = segLen > 0 ? (traveled - segStart) / segLen : 0.0;

    final a = _points[segIdx];
    final b = _points[segIdx + 1];

    final lat = a.latitude + (b.latitude - a.latitude) * frac;
    final lng = a.longitude + (b.longitude - a.longitude) * frac;

    positionNotifier.value = LatLng(lat, lng);
    _emitUpdate(traveled);
    _onSavePosition?.call(lat, lng);
  }

  void _emitUpdate(double traveled) {
    if (_points.length < 2) return;
    if (positionNotifier.value == null) return;

    int segIdx = 0;
    for (int i = 1; i < _cumulativeDist.length; i++) {
      if (traveled <= _cumulativeDist[i]) {
        segIdx = i - 1;
        break;
      }
    }

    final nextDist = _cumulativeDist[segIdx + 1] - traveled;
    final etaMin = (nextDist / 40.0) * 60.0;

    updateNotifier.value = SimulationUpdate(
      currentLat: positionNotifier.value!.latitude,
      currentLng: positionNotifier.value!.longitude,
      nextStopOrder: _stopOrders[segIdx + 1],
      distanceKm: nextDist,
      etaMinutes: etaMin,
    );
  }

  void stop() {
    _timer?.cancel();
    _timer = null;
    _points = [];
    _stopOrders = [];
    _cumulativeDist = [];
    _totalDist = 0;
    positionNotifier.value = null;
    updateNotifier.value = null;
    statusNotifier.value = _SimStatus.idle;
  }
}
