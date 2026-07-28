import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from '../application/auth.service';
import { DniQueryService } from '../application/dni-query.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '../../../modules/users/domain/user.entity';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: jest.Mocked<AuthService>;
  let dniQueryService: jest.Mocked<DniQueryService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            register: jest.fn(),
            login: jest.fn(),
          },
        },
        {
          provide: DniQueryService,
          useValue: {
            queryDni: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get(AuthService);
    dniQueryService = module.get(DniQueryService);
  });

  describe('register', () => {
    it('debe llamar a authService.register con los datos del DTO', async () => {
      const dto: RegisterDto = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'correcta123',
        role: UserRole.CITIZEN,
        zone: 'Z01',
        dni: '12345678',
      };
      const expectedResult = {
        access_token: 'jwt-token',
        user: {
          id: 'uuid',
          name: dto.name,
          email: dto.email,
          role: UserRole.CITIZEN,
          zone: 'Z01',
          dni: '12345678',
        },
      };
      authService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(dto);

      expect(authService.register).toHaveBeenCalledWith(
        dto.name,
        dto.email,
        dto.password,
        dto.role,
        dto.zone,
        dto.dni,
      );
      expect(result).toBe(expectedResult);
    });

    it('debe llamar a authService.register sin role, zone y dni si no se envían', async () => {
      const dto: RegisterDto = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'correcta123',
      };
      const expectedResult = {
        access_token: 'jwt-token',
        user: {
          id: 'uuid',
          name: dto.name,
          email: dto.email,
          role: UserRole.CITIZEN,
          zone: null,
          dni: null,
        },
      };
      authService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(dto);

      expect(authService.register).toHaveBeenCalledWith(
        dto.name,
        dto.email,
        dto.password,
        undefined,
        undefined,
        undefined,
      );
      expect(result).toBe(expectedResult);
    });
  });

  describe('login', () => {
    it('debe llamar a authService.login con email y password del DTO', async () => {
      const dto: LoginDto = {
        email: 'juan@example.com',
        password: 'correcta123',
      };
      const expectedResult = {
        access_token: 'jwt-token',
        user: {
          id: 'uuid',
          name: 'Juan',
          email: dto.email,
          role: UserRole.CITIZEN,
          zone: null,
        },
      };
      authService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(dto);

      expect(authService.login).toHaveBeenCalledWith(dto.email, dto.password);
      expect(result).toBe(expectedResult);
    });
  });

  describe('queryDni', () => {
    it('debe llamar a dniQueryService.queryDni con el dni del parámetro', async () => {
      const dni = '12345678';
      const expectedResult = { dni, nombreCompleto: 'Juan Pérez Quispe' };
      dniQueryService.queryDni.mockResolvedValue(expectedResult);

      const result = await controller.queryDni(dni);

      expect(dniQueryService.queryDni).toHaveBeenCalledWith(dni);
      expect(result).toBe(expectedResult);
    });
  });
});
