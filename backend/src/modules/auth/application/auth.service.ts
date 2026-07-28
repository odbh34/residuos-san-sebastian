import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { USER_REPOSITORY } from '../../users/domain/user.repository.interface';
import type { IUserRepository } from '../../users/domain/user.repository.interface';
import { UserRole } from '../../users/domain/user.entity';
import { AuthResult, JwtPayload } from '../domain/auth.types';

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(
    name: string,
    email: string,
    password: string,
    role: UserRole = UserRole.CITIZEN,
    zone?: string,
    dni?: string,
  ): Promise<AuthResult> {
    const existing = await this.userRepository.findByEmail(email);
    if (existing) throw new ConflictException('El correo ya está registrado');

    if (dni) {
      const existingDni = await this.userRepository.findByDni(dni);
      if (existingDni) throw new ConflictException('El DNI ya está registrado');
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await this.userRepository.create({
      name,
      email,
      password: hashed,
      role,
      zone: zone ?? null,
      dni: dni ?? null,
    });

    return this.buildResult(
      user.id,
      user.name,
      user.email,
      user.role,
      user.zone,
      user.dni,
    );
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) throw new UnauthorizedException('Credenciales inválidas');

    if (user.blockedUntil && user.blockedUntil > new Date()) {
      const minutes = Math.ceil(
        (user.blockedUntil.getTime() - Date.now()) / 60_000,
      );
      throw new ForbiddenException(
        `Cuenta bloqueada. Intente en ${minutes} minuto(s)`,
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 3) {
        user.blockedUntil = new Date(Date.now() + 5 * 60_000);
        user.failedLoginAttempts = 0;
      }
      await this.userRepository.save(user);
      throw new UnauthorizedException('Credenciales inválidas');
    }

    user.failedLoginAttempts = 0;
    user.blockedUntil = null;
    await this.userRepository.save(user);

    return this.buildResult(
      user.id,
      user.name,
      user.email,
      user.role,
      user.zone,
      user.dni,
    );
  }

  private buildResult(
    id: string,
    name: string,
    email: string,
    role: UserRole,
    zone: string | null,
    dni?: string | null,
  ): AuthResult {
    const payload: JwtPayload = { sub: id, email, role };
    return {
      access_token: this.jwtService.sign(payload),
      user: { id, name, email, role, zone, dni },
    };
  }
}
