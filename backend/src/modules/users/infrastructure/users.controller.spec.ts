import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from '../application/users.service';
import { UpdateUserZoneDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: jest.Mocked<UsersService>;

  const mockGuard = {
    canActivate: jest.fn((context) => {
      const req = context.switchToHttp().getRequest();
      req.user = { id: 'self-service-user-id' };
      return true;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: {
            updateZone: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue(mockGuard)
      .compile();

    controller = module.get<UsersController>(UsersController);
    usersService = module.get(UsersService);
  });

  describe('PATCH /me/zone (self-service)', () => {
    it('debe llamar a usersService.updateZone con el ID del usuario autenticado', async () => {
      const dto: UpdateUserZoneDto = { zone: 'Zona 05' };
      const expected = { id: 'self-service-user-id', zone: 'Zona 05' };
      usersService.updateZone.mockResolvedValue(expected);

      const result = await controller.updateMyZone(
        { id: 'self-service-user-id' },
        dto,
      );

      expect(usersService.updateZone).toHaveBeenCalledWith(
        'self-service-user-id',
        'Zona 05',
      );
      expect(result).toBe(expected);
    });
  });
});
