import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response, Request } from 'express';
import { ReportsService } from '../application/reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../users/domain/user.entity';

interface RequestWithUser extends Request {
  user: { id: string; email: string; role: string };
}

@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CITIZEN)
  @UseInterceptors(FileInterceptor('photo'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear reporte ciudadano con foto (HU-16)' })
  create(
    @UploadedFile() photo: Express.Multer.File,
    @Body() dto: CreateReportDto,
    @Req() req: RequestWithUser,
  ) {
    return this.reportsService.create(dto, req.user.id, photo);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar todos los reportes (admin)' })
  findAll() {
    return this.reportsService.findAll();
  }

  @Get('my')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CITIZEN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar mis reportes como ciudadano' })
  findMy(@Req() req: RequestWithUser) {
    return this.reportsService.findMyReports(req.user.id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar estado de un reporte (admin)' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
    @Req() req: RequestWithUser,
  ) {
    return this.reportsService.updateStatus(id, dto.status, req.user.id);
  }

  @Get(':id/status-history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Historial de cambios de estado de un reporte' })
  getStatusHistory(@Param('id') id: string) {
    return this.reportsService.getStatusHistory(id);
  }

  @Get(':id/photo')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener foto de un reporte (redirect)' })
  async getPhoto(@Param('id') id: string, @Res() res: Response) {
    const photoUrl = await this.reportsService.getPhotoUrl(id);
    res.redirect(photoUrl);
  }
}
