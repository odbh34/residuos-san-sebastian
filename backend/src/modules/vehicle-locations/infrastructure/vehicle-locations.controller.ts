import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { VehicleLocationsService } from '../application/vehicle-locations.service';
import { CreateVehicleLocationDto } from './dto/create-vehicle-location.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../users/domain/user.entity';

@Controller('vehicle-locations')
export class VehicleLocationsController {
  constructor(private readonly service: VehicleLocationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  create(@Body() dto: CreateVehicleLocationDto) {
    return this.service.create(dto);
  }

  @Post('batch')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.OPERATOR)
  createBatch(@Body() dtos: CreateVehicleLocationDto[]) {
    return this.service.createBatch(dtos);
  }

  @Get(':routeId/latest')
  findLatest(@Param('routeId') routeId: string) {
    return this.service.findLatest(routeId);
  }

  @Get(':routeId')
  findByRoute(@Param('routeId') routeId: string) {
    return this.service.findByRoute(routeId);
  }
}
