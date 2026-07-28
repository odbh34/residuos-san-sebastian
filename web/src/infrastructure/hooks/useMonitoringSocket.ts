import { useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import type { VehicleLocationPayload, AlertPayload } from '../../domain/vehicle-location';

export interface RouteStatusChangedPayload {
  routeId: string;
  routeName: string;
  status: string;
}

let socket: Socket | null = null;

export function useMonitoringSocket(
  onLocationUpdate: (payload: VehicleLocationPayload) => void,
  onAlert: (payload: AlertPayload) => void,
  onRouteStatusChanged: (payload: RouteStatusChangedPayload) => void,
) {
  const stableOnLocation = useCallback(onLocationUpdate, [onLocationUpdate]);
  const stableOnAlert = useCallback(onAlert, [onAlert]);
  const stableOnRouteStatus = useCallback(onRouteStatusChanged, [onRouteStatusChanged]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    socket = io('http://localhost:3000/notifications', {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('vehicle:location-updated', stableOnLocation);
    socket.on('alert:new', stableOnAlert);
    socket.on('route:status-changed', stableOnRouteStatus);

    return () => {
      socket?.off('vehicle:location-updated', stableOnLocation);
      socket?.off('alert:new', stableOnAlert);
      socket?.off('route:status-changed', stableOnRouteStatus);
      socket?.disconnect();
      socket = null;
    };
  }, [stableOnLocation, stableOnAlert, stableOnRouteStatus]);
}
