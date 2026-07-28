import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Get,
  Param,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from '../application/auth.service';
import { DniQueryService } from '../application/dni-query.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly dniQueryService: DniQueryService,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Registrar nuevo usuario con zona (HU-01, HU-02)' })
  @ApiResponse({ status: 201, description: 'Usuario registrado, devuelve JWT' })
  @ApiResponse({ status: 409, description: 'Correo ya registrado' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(
      dto.name,
      dto.email,
      dto.password,
      dto.role,
      dto.zone,
      dto.dni,
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión (HU-01)' })
  @ApiResponse({ status: 200, description: 'Login exitoso, devuelve JWT' })
  @ApiResponse({ status: 401, description: 'Credenciales inválidas' })
  @ApiResponse({ status: 403, description: 'Cuenta bloqueada (3 intentos)' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Get('dni/:dni')
  @ApiOperation({
    summary: 'Consultar información de un DNI para autocompletado',
  })
  @ApiResponse({
    status: 200,
    description: 'Datos del DNI encontrados o simulados',
  })
  @ApiResponse({ status: 400, description: 'DNI inválido' })
  queryDni(@Param('dni') dni: string) {
    return this.dniQueryService.queryDni(dni);
  }
}
