import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './ui/contexts/AuthContext';
import { ProtectedRoute } from './ui/components/ProtectedRoute';
import { PublicLayout } from './ui/components/PublicLayout';
import { LoginPage } from './ui/pages/LoginPage';
import { HomePage } from './ui/pages/HomePage';
import { AboutPage } from './ui/pages/AboutPage';
import { PrivacyPage } from './ui/pages/PrivacyPage';
import { DashboardPage } from './ui/pages/DashboardPage';
import { RoutesPage } from './ui/pages/RoutesPage';
import { RouteFormPage } from './ui/pages/RouteFormPage';
import { MapPage } from './ui/pages/MapPage';
import { UsersPage } from './ui/pages/UsersPage';
import { AssignmentsPage } from './ui/pages/AssignmentsPage';
import { ZonesPage } from './ui/pages/ZonesPage';
import { ZoneFormPage } from './ui/pages/ZoneFormPage';
import { ZonesMapPage } from './ui/pages/ZonesMapPage';
import { ReportsPage } from './ui/pages/ReportsPage';
import { ReportsMapPage } from './ui/pages/ReportsMapPage';
import { MonitoringPage } from './ui/pages/MonitoringPage';
import { AdminLayout } from './ui/components/AdminLayout';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public pages */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
          </Route>

          <Route path="/login" element={<LoginPage />} />

          {/* Protected Administrative Layout */}
          <Route
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/routes/new" element={<RouteFormPage />} />
            <Route path="/routes/:id/edit" element={<RouteFormPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/users" element={<UsersPage />} />
            <Route path="/assignments" element={<AssignmentsPage />} />
            <Route path="/zones" element={<ZonesPage />} />
            <Route path="/zones/new" element={<ZoneFormPage />} />
            <Route path="/zones/:id/edit" element={<ZoneFormPage />} />
            <Route path="/zones/map" element={<ZonesMapPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/reports/map" element={<ReportsMapPage />} />
            <Route path="/monitoring" element={<MonitoringPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
