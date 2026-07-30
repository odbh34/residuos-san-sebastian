import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'infrastructure/service_locator.dart';
import 'infrastructure/fcm/fcm_service.dart';
import 'infrastructure/http/api_client.dart';
import 'infrastructure/auth/token_storage.dart';
import 'ui/screens/home_screen.dart';
import 'ui/screens/public_routes_screen.dart';
import 'ui/screens/login_screen.dart';
import 'ui/screens/my_route_screen.dart';
import 'ui/screens/register_screen.dart';
import 'ui/screens/dashboard_screen.dart';
import 'ui/screens/operator_dashboard_screen.dart';
import 'ui/screens/profile_screen.dart';
import 'ui/screens/report_screen.dart';
import 'ui/screens/historial_screen.dart';
import 'ui/screens/report_detail_screen.dart';
import 'ui/screens/zone_detail_screen.dart';
import 'ui/screens/my_zone_screen.dart';
import 'ui/screens/privacy_policy_screen.dart';
import 'ui/screens/notification_settings_screen.dart';

final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

FcmService? fcmService;

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp();
  ServiceLocator.setup();
  runApp(const App());
}

class App extends StatefulWidget {
  const App({super.key});

  @override
  State<App> createState() => _AppState();
}

class _AppState extends State<App> {
  @override
  void initState() {
    super.initState();
    fcmService = FcmService(
      client: ApiClient(),
      storage: TokenStorage(),
      navigatorKey: navigatorKey,
    );
    fcmService!.init().then((_) async {
      final token = await TokenStorage().getToken();
      if (token != null) {
        await fcmService!.registerAfterLogin();
        final userInfo = await TokenStorage().getUserInfo();
        final zoneName = userInfo['zone'];
        if (zoneName != null) {
          await fcmService!.subscribeToZoneTopic(zoneName);
        }
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Residuos San Sebastián',
      debugShowCheckedModeBanner: false,
      navigatorKey: navigatorKey,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF2D6A2D)),
        useMaterial3: true,
      ),
      navigatorObservers: [routeObserver],
      initialRoute: '/home',
      routes: {
        '/home': (_) => const HomeScreen(),
        '/': (_) => const PublicRoutesScreen(),
        '/login': (_) => const LoginScreen(),
        '/my-route': (_) => const MyRouteScreen(),
        '/register': (_) => const RegisterScreen(),
        '/dashboard': (_) => const DashboardScreen(),
        '/operator-dashboard': (_) => const OperatorDashboardScreen(),
        '/profile': (_) => const ProfileScreen(),
        '/report': (_) => const ReportScreen(),
        '/historial': (_) => const HistorialScreen(),
        '/report-detail': (_) => const ReportDetailScreen(),
        '/zone-detail': (_) => const ZoneDetailScreen(),
        '/my-zone': (_) => const MyZoneScreen(),
        '/privacy-policy': (_) => const PrivacyPolicyScreen(),
        '/notification-settings': (_) => const NotificationSettingsScreen(),
      },
    );
  }
}
