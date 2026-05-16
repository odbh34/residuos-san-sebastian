export type RouteStatus = 'pending' | 'in_progress' | 'completed';

export interface Route {
  id: string;
  name: string;
  description: string | null;
  zoneId: string | null;
  scheduledDate: string;
  scheduledTime: string;
  status: RouteStatus;
  operatorId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRouteDto {
  name: string;
  description?: string;
  zoneId?: string;
  scheduledDate: string;
  scheduledTime: string;
  operatorId?: string;
}

export type UpdateRouteDto = Partial<CreateRouteDto>;
