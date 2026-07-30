import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import '../http/api_client.dart';
import '../auth/token_storage.dart';

class FcmService {
  final ApiClient _client;
  final TokenStorage _storage;
  final FlutterLocalNotificationsPlugin _localNotifications;
  final FirebaseMessaging _messaging;
  final GlobalKey<NavigatorState> navigatorKey;

  FcmService({
    required ApiClient client,
    required TokenStorage storage,
    required this.navigatorKey,
  })  : _client = client,
        _storage = storage,
        _localNotifications = FlutterLocalNotificationsPlugin(),
        _messaging = FirebaseMessaging.instance;

  Future<void> init() async {
    await _setupLocalNotifications();
    await _requestPermission();

    FirebaseMessaging.onMessage.listen(_handleForegroundMessage);
    FirebaseMessaging.onMessageOpenedApp.listen(_handleNotificationTap);
    final initialMessage = await _messaging.getInitialMessage();
    if (initialMessage != null) {
      _handleNotificationTap(initialMessage);
    }
  }

  Future<void> registerAfterLogin() async {
    final token = await _messaging.getToken();
    if (token != null) await _registerToken(token);
    _messaging.onTokenRefresh.listen(_registerToken);
  }

  Future<void> _setupLocalNotifications() async {
    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );
    const settings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );
    await _localNotifications.initialize(
      settings,
      onDidReceiveNotificationResponse: (response) {
        final payload = response.payload;
        if (payload != null) {
          _navigateFromPayload(payload);
        }
      },
    );
  }

  Future<void> _requestPermission() async {
    final messaging = FirebaseMessaging.instance;
    await messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );
  }

  Future<void> _registerToken(String token) async {
    final savedToken = await _storage.getToken();
    if (savedToken == null) return;
    try {
      await _client.post('/fcm/register', {
        'token': token,
        'platform': 'android',
      }, token: savedToken);
    } catch (_) {}
  }

  Future<void> _handleForegroundMessage(RemoteMessage message) async {
    final title = message.notification?.title ?? 'Notificación';
    final body = message.notification?.body ?? '';
    final data = message.data;
    final payload = jsonEncode(data);

    const androidDetails = AndroidNotificationDetails(
      'fcm_channel',
      'Notificaciones FCM',
      channelDescription: 'Notificaciones push de la app',
      importance: Importance.high,
      priority: Priority.high,
    );
    const details = NotificationDetails(android: androidDetails);
    await _localNotifications.show(
      DateTime.now().millisecondsSinceEpoch ~/ 1000,
      title,
      body,
      details,
      payload: payload,
    );
  }

  void _handleNotificationTap(RemoteMessage message) {
    final data = message.data;
    if (data.isNotEmpty) {
      _navigateFromPayload(jsonEncode(data));
    }
  }

  void _navigateFromPayload(String payloadStr) {
    try {
      final data = jsonDecode(payloadStr) as Map<String, dynamic>;
      final type = data['type'] as String?;
      final navigator = navigatorKey.currentState;
      if (navigator == null) return;

      switch (type) {
        case 'vehicle_approaching':
          final routeId = data['routeId'] as String?;
          if (routeId != null) {
            navigator.pushNamed('/zone-detail');
          }
        case 'schedule_changed':
          navigator.pushNamed('/zone-detail');
      }
    } catch (_) {}
  }

  Future<void> subscribeToTopic(String topic) async {
    await _messaging.subscribeToTopic(topic);
  }

  Future<void> unsubscribeFromTopic(String topic) async {
    await _messaging.unsubscribeFromTopic(topic);
  }

  Future<void> subscribeToZoneTopic(String? zoneName) async {
    if (zoneName == null) return;
    final digits = zoneName.replaceAll(RegExp(r'[^0-9]'), '');
    final zoneNumber = int.tryParse(digits);
    if (zoneNumber == null) return;
    await subscribeToTopic('zona_${zoneNumber}_schedule');
  }

  Future<void> unsubscribeFromZoneTopic(String? zoneName) async {
    if (zoneName == null) return;
    final digits = zoneName.replaceAll(RegExp(r'[^0-9]'), '');
    final zoneNumber = int.tryParse(digits);
    if (zoneNumber == null) return;
    await unsubscribeFromTopic('zona_${zoneNumber}_schedule');
  }

  Future<void> subscribeToStopTopic(String stopId) async {
    await subscribeToTopic('stop_$stopId');
  }

  Future<void> unsubscribeFromStopTopic(String stopId) async {
    await unsubscribeFromTopic('stop_$stopId');
  }
}
