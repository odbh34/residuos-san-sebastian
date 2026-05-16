export interface RouteStop {
  id: string;
  routeId: string;
  order: number;
  latitude: number;
  longitude: number;
  label: string | null;
  createdAt: string;
}

export interface CreateRouteStopDto {
  latitude: number;
  longitude: number;
  label?: string;
}
