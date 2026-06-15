import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from '../application/auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UserRole } from '../../../modules/users/domain/user.entity';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: jest.Mocked<AuthService>;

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
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get(AuthService);
  });

  describe('register', () => {
    it('debe llamar a authService.register con los datos del DTO', async () => {
      const dto: RegisterDto = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'correcta123',
        role: UserRole.CITIZEN,
        zone: 'Z01',
      };
      const expectedResult = {
        access_token: 'jwt-token',
        user: { id: 'uuid', name: dto.name, email: dto.email, role: UserRole.CITIZEN, zone: 'Z01' },
      };
      authService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(dto);

      expect(authService.register).toHaveBeenCalledWith(dto.name, dto.email, dto.password, dto.role, dto.zone);
      expect(result).toBe(expectedResult);
    });

    it('debe llamar a authService.register sin role y zone si no se envían', async () => {
      const dto: RegisterDto = {
        name: 'Juan Pérez',
        email: 'juan@example.com',
        password: 'correcta123',
      };
      const expectedResult = {
        access_token: 'jwt-token',
        user: { id: 'uuid', name: dto.name, email: dto.email, role: UserRole.CITIZEN, zone: null },
      };
      authService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(dto);

      expect(authService.register).toHaveBeenCalledWith(dto.name, dto.email, dto.password, undefined, undefined);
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
        user: { id: 'uuid', name: 'Juan', email: dto.email, role: UserRole.CITIZEN, zone: null },
      };
      authService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(dto);

      expect(authService.login).toHaveBeenCalledWith(dto.email, dto.password);
      expect(result).toBe(expectedResult);
    });
  });
});
