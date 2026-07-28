export interface VehicleLocationPayload {
  routeId: string;
  latitude: number;
  longitude: number;
  createdAt: string;
}

export interface AlertPayload {
  type: 'deviation' | 'delay';
  routeId: string;
  message: string;
  data?: Record<string, unknown>;
}
