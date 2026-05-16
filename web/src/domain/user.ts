export type UserRole = 'admin' | 'operator' | 'citizen';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  zone: string | null;
}

export interface LoginResponse {
  access_token: string;
  user: User;
}
