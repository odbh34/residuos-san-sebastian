import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { ReactNode } from 'react';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token, user } = useAuth();
  if (!token || user?.role !== 'admin') return <Navigate to="/login" replace />;
  return <>{children}</>;
}
