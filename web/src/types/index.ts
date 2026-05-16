export type RouteStatus = 'pending' | 'in_progress' | 'completed';

export interface Route {
  id: string;
  name: string;
  description: string | null;
  zones: string[];
  scheduledDate: string;
  scheduledTime: string;
  status: RouteStatus;
  operatorId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'operator' | 'citizen';
  zone: string | null;
}

export interface LoginResponse {
  access_token: string;
  user: ApiUser;
}
