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
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ZonesService } from '../application/zones.service';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../users/domain/user.entity';

interface RequestWithUser extends Request {
  user: { sub: string };
}

@Controller('zones')
export class ZonesController {
  constructor(private readonly zonesService: ZonesService) {}

  /** Lista todas las zonas registradas. */
  @Get()
  findAll() {
    return this.zonesService.findAll();
  }

  /** Busca una zona por su ID. Lanza error 404 si no existe. */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.zonesService.findById(id);
  }

  /** Crea una zona y guarda un registro de auditoría con el usuario que la creó. */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateZoneDto, @Req() req: RequestWithUser) {
    return this.zonesService.create(dto, req.user.sub);
  }

  /** Actualiza una zona. Si cambia el horario, verifica que no tenga rutas activas. */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateZoneDto,
    @Req() req: RequestWithUser,
  ) {
    return this.zonesService.update(id, dto, req.user.sub);
  }

  /** Elimina una zona. Verifica que no tenga rutas activas antes de borrarla. */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.zonesService.remove(id, req.user.sub);
  }
}
