import { UserRole } from '../../users/domain/user.entity';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  access_token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    zone: string | null;
    dni?: string | null;
  };
}
