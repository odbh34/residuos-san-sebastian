import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { VehicleLocationsService } from '../application/vehicle-locations.service';
import { CreateVehicleLocationDto } from './dto/create-vehicle-location.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../users/domain/user.entity';

@ApiTags('vehicle-locations')
@Controller('vehicle-locations')
export class VehicleLocationsController {
  constructor(private readonly service: VehicleLocationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enviar ubicación del vehículo (operador)' })
  create(@Body() dto: CreateVehicleLocationDto) {
    return this.service.create(dto);
  }

  @Post('batch')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enviar lote de ubicaciones del vehículo (operador)' })
  createBatch(@Body() dtos: CreateVehicleLocationDto[]) {
    return this.service.createBatch(dtos);
  }

  @Get(':routeId/latest')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener última ubicación del vehículo por ruta (HU-22)' })
  @ApiResponse({ status: 200, description: 'Última ubicación del vehículo' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  findLatest(@Param('routeId') routeId: string) {
    return this.service.findLatest(routeId);
  }

  @Get(':routeId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener todas las ubicaciones del vehículo por ruta' })
  @ApiResponse({ status: 200, description: 'Lista de ubicaciones del vehículo' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  findByRoute(@Param('routeId') routeId: string) {
    return this.service.findByRoute(routeId);
  }
}
