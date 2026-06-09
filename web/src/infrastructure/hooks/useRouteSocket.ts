import { useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

export interface RouteStatusChangedPayload {
  routeId: string;
  routeName: string;
  status: string;
}

let socket: Socket | null = null;

export function useRouteSocket(
  onStatusChanged: (payload: RouteStatusChangedPayload) => void,
) {
  const stableCallback = useCallback(onStatusChanged, [onStatusChanged]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;

    socket = io('http://localhost:3000/notifications', {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('route:status-changed', stableCallback);

    return () => {
      socket?.off('route:status-changed', stableCallback);
      socket?.disconnect();
      socket = null;
    };
  }, [stableCallback]);
}
