import 'http/api_client.dart';
import 'auth/token_storage.dart';
import 'repositories/auth_repository.dart';
import 'repositories/route_repository.dart';
import 'repositories/route_stop_repository.dart';
import '../domain/use_cases/get_routes.dart';
import '../domain/use_cases/get_my_route.dart';
import '../domain/use_cases/start_route.dart';
import '../domain/use_cases/finish_route.dart';
import '../domain/use_cases/get_route_stops.dart';
import '../domain/use_cases/login.dart';
import '../domain/use_cases/logout.dart';
import '../domain/use_cases/get_saved_user.dart';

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

  static void setup() {
    final client = ApiClient();
    final storage = TokenStorage();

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
  }
}
