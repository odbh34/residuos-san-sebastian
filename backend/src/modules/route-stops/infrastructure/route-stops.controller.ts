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
import { RouteStopsService } from '../application/route-stops.service';
import { CreateRouteStopDto } from './dto/create-route-stop.dto';
import { ReorderStopsDto } from './dto/reorder-stops.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../users/domain/user.entity';

// IMPORTANTE: 'reorder' debe definirse antes de ':stopId' para evitar conflictos de rutas
@ApiTags('route-stops')
@Controller('routes/:routeId/stops')
export class RouteStopsController {
  constructor(private readonly stopsService: RouteStopsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar paradas de una ruta' })
  findAll(@Param('routeId') routeId: string) {
    return this.stopsService.findByRoute(routeId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Agregar parada a una ruta (admin)' })
  addStop(@Param('routeId') routeId: string, @Body() dto: CreateRouteStopDto) {
    return this.stopsService.addStop(routeId, dto);
  }

  @Patch('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reordenar paradas de una ruta (admin)' })
  reorder(@Param('routeId') routeId: string, @Body() dto: ReorderStopsDto) {
    return this.stopsService.reorder(routeId, dto);
  }

  @Delete(':stopId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Eliminar parada de una ruta (admin)' })
  deleteStop(
    @Param('routeId') routeId: string,
    @Param('stopId') stopId: string,
  ) {
    return this.stopsService.deleteStop(routeId, stopId);
  }
}
