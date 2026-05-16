import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './ui/contexts/AuthContext';
import { ProtectedRoute } from './ui/components/ProtectedRoute';
import { LoginPage } from './ui/pages/LoginPage';
import { DashboardPage } from './ui/pages/DashboardPage';
import { RouteFormPage } from './ui/pages/RouteFormPage';
import { MapPage } from './ui/pages/MapPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/routes/new"
            element={
              <ProtectedRoute>
                <RouteFormPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/routes/:id/edit"
            element={
              <ProtectedRoute>
                <RouteFormPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/map"
            element={
              <ProtectedRoute>
                <MapPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
