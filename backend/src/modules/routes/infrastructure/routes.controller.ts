import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoutesService } from '../application/routes.service';
import { CreateRouteDto } from './dto/create-route.dto';
import { UpdateRouteDto } from './dto/update-route.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { UserRole } from '../../users/domain/user.entity';

@ApiTags('routes')
@Controller('routes')
export class RoutesController {
  constructor(private readonly routesService: RoutesService) {}

  // ── Público (sin auth) ───────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'Listar todas las rutas (público)' })
  findAll() {
    return this.routesService.findAll();
  }

  // CRÍTICO: este endpoint debe ir ANTES de :id para que NestJS no
  // confunda "operator" con un UUID de ruta.
  @Get('operator/my-route')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ruta asignada al operador para hoy' })
  findMyRoute(@CurrentUser() user: { id: string }) {
    return this.routesService.findMyRoute(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de una ruta (público)' })
  findOne(@Param('id') id: string) {
    return this.routesService.findById(id);
  }

  // ── Solo admin ───────────────────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear ruta (solo admin)' })
  create(@Body() dto: CreateRouteDto) {
    return this.routesService.create(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Modificar ruta (solo admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateRouteDto) {
    return this.routesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar ruta (solo admin)' })
  delete(@Param('id') id: string) {
    return this.routesService.delete(id);
  }

  // ── Solo operador ────────────────────────────────────────────────

  @Patch(':id/start')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Operador marca inicio de ruta' })
  startRoute(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.routesService.startRoute(id, user.id);
  }

  @Patch(':id/finish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Operador marca fin de ruta' })
  finishRoute(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.routesService.finishRoute(id, user.id);
  }
}
