import 'package:flutter/material.dart';
import 'infrastructure/service_locator.dart';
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

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  ServiceLocator.setup();
  runApp(const App());
}

class App extends StatelessWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Residuos San Sebastián',
      debugShowCheckedModeBanner: false,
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
      },
    );
  }
}
