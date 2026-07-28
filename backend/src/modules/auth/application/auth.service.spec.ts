import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { USER_REPOSITORY } from '../../../modules/users/domain/user.repository.interface';
import type { IUserRepository } from '../../../modules/users/domain/user.repository.interface';
import { UserRole, User } from '../../../modules/users/domain/user.entity';

const mockUser = (overrides: Partial<User> = {}): User => ({
  id: 'uuid-123',
  name: 'Juan Pérez',
  email: 'juan@example.com',
  password: bcrypt.hashSync('correcta123', 10),
  role: UserRole.CITIZEN,
  zone: null,
  dni: null,
  isVerified: false,
  failedLoginAttempts: 0,
  blockedUntil: null,
  createdAt: new Date(),
  ...overrides,
});

describe('AuthService', () => {
  let service: AuthService;
  let userRepository: jest.Mocked<IUserRepository>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: USER_REPOSITORY,
          useValue: {
            findByEmail: jest.fn(),
            findById: jest.fn(),
            findByDni: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            findAll: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('fake-jwt-token'),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    userRepository = module.get(USER_REPOSITORY);
    jwtService = module.get(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('debe registrar un nuevo usuario exitosamente y retornar AuthResult con JWT', async () => {
      const user = mockUser();
      userRepository.findByEmail.mockResolvedValue(null);
      userRepository.create.mockResolvedValue(user);

      const result = await service.register(
        'Juan Pérez',
        'juan@example.com',
        'correcta123',
        UserRole.CITIZEN,
      );

      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        'juan@example.com',
      );
      expect(userRepository.create).toHaveBeenCalledWith({
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: expect.any(String),
        role: UserRole.CITIZEN,
        zone: null,
        dni: null,
      });
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: user.id,
        email: user.email,
        role: user.role,
      });
      expect(result).toEqual({
        access_token: 'fake-jwt-token',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          zone: user.zone,
          dni: user.dni,
        },
      });
    });

    it('debe lanzar ConflictException si el email ya está registrado', async () => {
      const existingUser = mockUser();
      userRepository.findByEmail.mockResolvedValue(existingUser);

      await expect(
        service.register('Juan Pérez', 'juan@example.com', 'correcta123'),
      ).rejects.toThrow(ConflictException);

      expect(userRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('debe iniciar sesión exitosamente con credenciales válidas y retornar AuthResult con JWT', async () => {
      const user = mockUser();
      userRepository.findByEmail.mockResolvedValue(user);
      userRepository.save.mockResolvedValue(user);

      const result = await service.login('juan@example.com', 'correcta123');

      expect(userRepository.findByEmail).toHaveBeenCalledWith(
        'juan@example.com',
      );
      expect(user.failedLoginAttempts).toBe(0);
      expect(user.blockedUntil).toBeNull();
      expect(userRepository.save).toHaveBeenCalledWith(user);
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: user.id,
        email: user.email,
        role: user.role,
      });
      expect(result).toEqual({
        access_token: 'fake-jwt-token',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          zone: user.zone,
          dni: user.dni,
        },
      });
    });

    it('debe lanzar UnauthorizedException si el email no está registrado', async () => {
      userRepository.findByEmail.mockResolvedValue(null);

      await expect(
        service.login('noexiste@example.com', 'cualquier12'),
      ).rejects.toThrow(UnauthorizedException);

      expect(userRepository.save).not.toHaveBeenCalled();
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('debe lanzar UnauthorizedException si la contraseña es incorrecta e incrementar failedLoginAttempts', async () => {
      const user = mockUser({ failedLoginAttempts: 0 });
      userRepository.findByEmail.mockResolvedValue(user);
      userRepository.save.mockResolvedValue(user);

      await expect(
        service.login('juan@example.com', 'contraseñamal'),
      ).rejects.toThrow(UnauthorizedException);

      expect(user.failedLoginAttempts).toBe(1);
    });

    it('debe bloquear la cuenta en el 3er intento fallido y lanzar UnauthorizedException', async () => {
      const user = mockUser({ failedLoginAttempts: 2 });
      userRepository.findByEmail.mockResolvedValue(user);
      userRepository.save.mockImplementation(async (u) => u);

      await expect(
        service.login('juan@example.com', 'contraseñamal'),
      ).rejects.toThrow(UnauthorizedException);

      expect(user.failedLoginAttempts).toBe(0);
      expect(user.blockedUntil).toBeInstanceOf(Date);
      expect(user.blockedUntil.getTime()).toBeGreaterThan(Date.now());
    });

    it('debe lanzar ForbiddenException si la cuenta está bloqueada (dentro de los 5 minutos)', async () => {
      const blockedUser = mockUser({
        failedLoginAttempts: 3,
        blockedUntil: new Date(Date.now() + 4 * 60 * 1000),
      });
      userRepository.findByEmail.mockResolvedValue(blockedUser);

      await expect(
        service.login('juan@example.com', 'correcta123'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('debe permitir iniciar sesión si el bloqueo ha expirado (pasaron los 5 minutos)', async () => {
      const expiredBlockUser = mockUser({
        failedLoginAttempts: 3,
        blockedUntil: new Date(Date.now() - 1 * 60 * 1000),
      });
      userRepository.findByEmail.mockResolvedValue(expiredBlockUser);
      userRepository.save.mockImplementation(async (u) => u);

      const result = await service.login('juan@example.com', 'correcta123');

      expect(expiredBlockUser.failedLoginAttempts).toBe(0);
      expect(expiredBlockUser.blockedUntil).toBeNull();
      expect(result.access_token).toBe('fake-jwt-token');
    });

    it('debe resetear failedLoginAttempts y blockedUntil tras un login exitoso', async () => {
      const user = mockUser({ failedLoginAttempts: 1, blockedUntil: null });
      userRepository.findByEmail.mockResolvedValue(user);
      userRepository.save.mockImplementation(async (u) => u);

      await service.login('juan@example.com', 'correcta123');

      expect(user.failedLoginAttempts).toBe(0);
      expect(user.blockedUntil).toBeNull();
    });
  });
});
