import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { Readable } from 'stream';
import { Repository } from 'typeorm';
import {
  REPORT_REPOSITORY,
  IReportRepository,
} from '../domain/report.repository.interface';
import { Report, ReportStatus } from '../domain/report.entity';
import { ReportStatusLog } from '../domain/report-status-log.entity';
import { CreateReportDto } from '../infrastructure/dto/create-report.dto';

@Injectable()
export class ReportsService {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: IReportRepository,
    @InjectRepository(ReportStatusLog)
    private readonly statusLogRepo: Repository<ReportStatusLog>,
    private readonly eventEmitter: EventEmitter2,
    private readonly configService: ConfigService,
  ) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
      secure: true,
    });
  }

  async create(
    dto: CreateReportDto,
    citizenId: string,
    photo: Express.Multer.File,
  ): Promise<Report> {
    if (!photo) throw new BadRequestException('La foto es obligatoria');

    const uploadResult = await this.uploadPhoto(photo);

    return this.reportRepository.create({
      latitude: dto.latitude,
      longitude: dto.longitude,
      photoUrl: uploadResult.secure_url,
      description: dto.description ?? null,
      citizenId,
    });
  }

  findAll(): Promise<Report[]> {
    return this.reportRepository.findAll();
  }

  async updateStatus(
    id: string,
    status: ReportStatus,
    changedBy?: string,
  ): Promise<Report> {
    const report = await this.reportRepository.findById(id);
    if (!report) throw new NotFoundException('Reporte no encontrado');
    const previousStatus = report.status;
    const citizenId = report.citizenId;
    report.status = status;
    const saved = await this.reportRepository.save(report);
    await this.statusLogRepo.save({
      reportId: id,
      previousStatus,
      newStatus: status,
      changedBy,
    });
    this.eventEmitter.emit('report.status.changed', {
      reportId: id,
      citizenId,
      oldStatus: previousStatus,
      newStatus: status,
      changedBy,
    });
    return saved;
  }

  async getStatusHistory(id: string) {
    const report = await this.reportRepository.findById(id);
    if (!report) throw new NotFoundException('Reporte no encontrado');
    return this.statusLogRepo.find({
      where: { reportId: id },
      order: { createdAt: 'ASC' },
    });
  }

  findMyReports(citizenId: string): Promise<Report[]> {
    return this.reportRepository.findByCitizenId(citizenId);
  }

  async getPhotoUrl(id: string): Promise<string> {
    const report = await this.reportRepository.findById(id);
    if (!report) throw new NotFoundException('Reporte no encontrado');
    return report.photoUrl;
  }

  private uploadPhoto(photo: Express.Multer.File): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          folder: 'residuos-san-sebastian/reports',
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result) {
            reject(
              new InternalServerErrorException(
                error?.message ?? 'No se pudo subir la foto a Cloudinary',
              ),
            );
            return;
          }

          resolve(result);
        },
      );

      Readable.from(photo.buffer).pipe(upload);
    });
  }
}
