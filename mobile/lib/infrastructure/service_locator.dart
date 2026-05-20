import 'http/api_client.dart';
import 'auth/token_storage.dart';
import 'websocket/websocket_service.dart';
import 'repositories/auth_repository.dart';
import 'repositories/route_repository.dart';
import 'repositories/route_stop_repository.dart';
import 'repositories/notification_repository.dart';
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

  static void setup() {
    final client = ApiClient();
    final storage = TokenStorage();

    wsService = WebSocketService();
    notificationRepo = NotificationRepository(client, storage);

    final routeRepo = RouteRepository(client, storage);
    final routeStopRepo = RouteStopRepository(client);
    final authRepo = AuthRepository(client, storage);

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
  }
}
