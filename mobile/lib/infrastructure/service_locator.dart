import 'package:flutter/widgets.dart';
import 'http/api_client.dart';
import 'auth/token_storage.dart';
import 'websocket/websocket_service.dart';
import 'repositories/auth_repository.dart';
import 'repositories/route_repository.dart';
import 'repositories/route_stop_repository.dart';
import 'repositories/notification_repository.dart';
import 'repositories/report_repository.dart';
import 'repositories/zone_repository.dart';
import '../domain/use_cases/get_routes.dart';
import '../domain/use_cases/get_my_route.dart';
import '../domain/use_cases/start_route.dart';
import '../domain/use_cases/finish_route.dart';
import '../domain/use_cases/get_route_stops.dart';
import '../domain/use_cases/login.dart';
import '../domain/use_cases/logout.dart';
import '../domain/use_cases/get_saved_user.dart';
import '../domain/use_cases/get_notifications.dart';
import '../domain/use_cases/mark_as_read.dart';
import '../domain/use_cases/delete_notification.dart';
import '../domain/use_cases/get_zones.dart';
import '../domain/use_cases/register_user.dart';
import '../domain/use_cases/query_dni.dart';
import '../domain/use_cases/update_user_zone.dart';

final RouteObserver<ModalRoute<void>> routeObserver = RouteObserver<ModalRoute<void>>();

class ServiceLocator {
  ServiceLocator._();

  static late final GetRoutes getRoutes;
  static late final GetMyRoute getMyRoute;
  static late final StartRoute startRoute;
  static late final FinishRoute finishRoute;
  static late final GetRouteStops getRouteStops;
  static late final Login login;
  static late final Logout logout;
  static late final GetSavedUser getSavedUser;
  static late final WebSocketService wsService;
  static late final NotificationRepository notificationRepo;
  static late final GetNotifications getNotifications;
  static late final MarkAsRead markAsRead;
  static late final DeleteNotification deleteNotification;
  static late final GetZones getZones;
  static late final RegisterUser registerUser;
  static late final QueryDni queryDni;
  static late final UpdateUserZone updateUserZone;
  static late final RouteRepository routeRepo;
  static late final ReportRepository reportRepo;

  static void setup() {
    final client = ApiClient();
    final storage = TokenStorage();

    wsService = WebSocketService();
    notificationRepo = NotificationRepository(client, storage);

    routeRepo = RouteRepository(client, storage);
    final routeStopRepo = RouteStopRepository(client);
    final authRepo = AuthRepository(client, storage);
    final zoneRepo = ZoneRepository(client);
    reportRepo = ReportRepository(client, storage);

    getRoutes = GetRoutes(routeRepo);
    getMyRoute = GetMyRoute(routeRepo);
    startRoute = StartRoute(routeRepo);
    finishRoute = FinishRoute(routeRepo);
    getRouteStops = GetRouteStops(routeStopRepo);
    login = Login(authRepo);
    logout = Logout(authRepo);
    getSavedUser = GetSavedUser(authRepo);
    getNotifications = GetNotifications(notificationRepo);
    markAsRead = MarkAsRead(notificationRepo);
    deleteNotification = DeleteNotification(notificationRepo);
    getZones = GetZones(zoneRepo);
    registerUser = RegisterUser(authRepo);
    queryDni = QueryDni(authRepo);
    updateUserZone = UpdateUserZone(authRepo);
  }
}
