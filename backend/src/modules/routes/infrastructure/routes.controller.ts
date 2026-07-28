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
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { RoutesService } from '../application/routes.service';
import { CreateRouteDto } from './dto/create-route.dto';
import { UpdateRouteDto } from './dto/update-route.dto';
import { AssignOperatorDto } from './dto/assign-operator.dto';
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
  @ApiQuery({ name: 'zoneId', required: false })
  @ApiQuery({ name: 'date', required: false })
  @ApiQuery({ name: 'status', required: false })
  findAll(
    @Query('zoneId') zoneId?: string,
    @Query('date') date?: string,
    @Query('status') status?: string,
  ) {
    return this.routesService.findAll({ zoneId, date, status });
  }

  // CRÍTICO: estos endpoints deben ir ANTES de :id para que NestJS no
  // confunda la ruta con un UUID.
  @Get('operator/my-route')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ruta asignada al operador para hoy' })
  findMyRoute(@CurrentUser() user: { id: string }) {
    return this.routesService.findMyRoute(user.id);
  }

  @Get('operator/today')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Rutas del operador para una fecha (por defecto hoy)',
  })
  @ApiQuery({ name: 'date', required: false })
  async findMyRoutesToday(
    @CurrentUser() user: { id: string },
    @Query('date') date?: string,
  ) {
    await this.routesService.logDashboardAccess(user.id);
    return this.routesService.findMyRoutesToday(user.id, date);
  }

  @Get('operator/history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Historial de rutas completadas del operador' })
  findMyHistory(@CurrentUser() user: { id: string }) {
    return this.routesService.findMyHistory(user.id);
  }

  @Get('operator/upcoming')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Próximas rutas del operador (7 días)' })
  findMyUpcoming(@CurrentUser() user: { id: string }) {
    return this.routesService.findMyUpcoming(user.id);
  }

  @Get(':id/assignment-history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Historial de asignaciones de una ruta (admin)' })
  getAssignmentHistory(@Param('id') id: string) {
    return this.routesService.getAssignmentHistory(id);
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

  @Patch(':id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Asignar operador a una ruta (admin)' })
  assignOperator(
    @Param('id') id: string,
    @Body() dto: AssignOperatorDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.routesService.assignOperator(id, dto.operatorId, user.id);
  }

  @Patch(':id/unassign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Desasignar operador de una ruta (admin)' })
  unassignOperator(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.routesService.unassignOperator(id, user.id);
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
  startRoute(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.routesService.startRoute(id, user.id);
  }

  @Patch(':id/finish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Operador marca fin de ruta' })
  finishRoute(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.routesService.finishRoute(id, user.id);
  }
}
