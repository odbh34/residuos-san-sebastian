import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Writable } from 'stream';
import { ReportsService } from './reports.service';
import {
  REPORT_REPOSITORY,
  IReportRepository,
} from '../domain/report.repository.interface';
import { Report, ReportStatus } from '../domain/report.entity';
import { ReportStatusLog } from '../domain/report-status-log.entity';
import { CreateReportDto } from '../infrastructure/dto/create-report.dto';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest
        .fn()
        .mockImplementation((_opts: any, callback: any) => {
          const ws = new Writable({
            write(_chunk: any, _encoding: any, next: any) {
              next();
            },
          });
          ws.on('finish', () => {
            callback(null, {
              secure_url: 'https://cloudinary.com/test-photo.jpg',
            });
          });
          return ws;
        }),
    },
  },
}));

const mockReport = (overrides: Partial<Report> = {}): Report => ({
  id: 'report-uuid-1',
  latitude: -13.535,
  longitude: -71.9147,
  photoUrl: 'https://cloudinary.com/test-photo.jpg',
  description: 'Restos de construcción',
  citizenId: 'citizen-uuid-1',
  status: ReportStatus.PENDING,
  createdAt: new Date('2026-07-14'),
  updatedAt: new Date('2026-07-14'),
  ...overrides,
});

const mockPhoto: Express.Multer.File = {
  buffer: Buffer.from('fake-image-data'),
  originalname: 'test.jpg',
  mimetype: 'image/jpeg',
  size: 1000,
  fieldname: 'photo',
  encoding: '7bit',
  destination: '',
  filename: 'test.jpg',
  path: '',
  stream: null,
};

describe('ReportsService', () => {
  let service: ReportsService;
  let reportRepository: jest.Mocked<IReportRepository>;
  let statusLogRepo: jest.Mocked<Repository<ReportStatusLog>>;
  let eventEmitter: jest.Mocked<EventEmitter2>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        {
          provide: REPORT_REPOSITORY,
          useValue: {
            findAll: jest.fn(),
            findById: jest.fn(),
            findByCitizenId: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(ReportStatusLog),
          useValue: {
            find: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              const config: Record<string, string> = {
                CLOUDINARY_CLOUD_NAME: 'test-cloud',
                CLOUDINARY_API_KEY: 'test-key',
                CLOUDINARY_API_SECRET: 'test-secret',
              };
              return config[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
    reportRepository = module.get(REPORT_REPOSITORY);
    statusLogRepo = module.get(getRepositoryToken(ReportStatusLog));
    eventEmitter = module.get(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('HU-16: debe lanzar BadRequestException si no se proporciona foto', async () => {
      const dto: CreateReportDto = { latitude: -13.535, longitude: -71.9147 };

      await expect(
        service.create(dto, 'citizen-uuid-1', undefined as any),
      ).rejects.toThrow(BadRequestException);

      expect(reportRepository.create).not.toHaveBeenCalled();
    });

    it('HU-16: debe subir la foto y crear el reporte exitosamente', async () => {
      const dto: CreateReportDto = { latitude: -13.535, longitude: -71.9147 };
      const report = mockReport();
      reportRepository.create.mockResolvedValue(report);

      const result = await service.create(dto, 'citizen-uuid-1', mockPhoto);

      expect(reportRepository.create).toHaveBeenCalledWith({
        latitude: dto.latitude,
        longitude: dto.longitude,
        photoUrl: 'https://cloudinary.com/test-photo.jpg',
        description: null,
        citizenId: 'citizen-uuid-1',
      });
      expect(result).toEqual(report);
    });

    it('HU-16: debe guardar la descripción cuando se proporciona', async () => {
      const dto: CreateReportDto = {
        latitude: -13.535,
        longitude: -71.9147,
        description: 'Restos de construcción',
      };
      const report = mockReport({ description: 'Restos de construcción' });
      reportRepository.create.mockResolvedValue(report);

      await service.create(dto, 'citizen-uuid-1', mockPhoto);

      expect(reportRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Restos de construcción' }),
      );
    });

    it('HU-16: debe guardar null en descripción cuando no se envía', async () => {
      const dto: CreateReportDto = { latitude: -13.535, longitude: -71.9147 };
      const report = mockReport({ description: null });
      reportRepository.create.mockResolvedValue(report);

      await service.create(dto, 'citizen-uuid-1', mockPhoto);

      expect(reportRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ description: null }),
      );
    });
  });

  describe('updateStatus', () => {
    it('HU-16: debe lanzar NotFoundException si el reporte no existe', async () => {
      reportRepository.findById.mockResolvedValue(null);

      await expect(
        service.updateStatus(
          'no-existe',
          ReportStatus.IN_PROGRESS,
          'admin-uuid',
        ),
      ).rejects.toThrow(NotFoundException);

      expect(reportRepository.save).not.toHaveBeenCalled();
    });

    it('HU-16: debe cambiar el estado, guardar el log y emitir el evento', async () => {
      const report = mockReport({ status: ReportStatus.PENDING });
      const updatedReport = mockReport({ status: ReportStatus.IN_PROGRESS });
      reportRepository.findById.mockResolvedValue(report);
      reportRepository.save.mockResolvedValue(updatedReport);

      const result = await service.updateStatus(
        'report-uuid-1',
        ReportStatus.IN_PROGRESS,
        'admin-uuid',
      );

      expect(report.status).toBe(ReportStatus.IN_PROGRESS);
      expect(reportRepository.save).toHaveBeenCalledWith(report);
      expect(statusLogRepo.save).toHaveBeenCalledWith({
        reportId: 'report-uuid-1',
        previousStatus: ReportStatus.PENDING,
        newStatus: ReportStatus.IN_PROGRESS,
        changedBy: 'admin-uuid',
      });
      expect(eventEmitter.emit).toHaveBeenCalledWith('report.status.changed', {
        reportId: 'report-uuid-1',
        citizenId: 'citizen-uuid-1',
        oldStatus: ReportStatus.PENDING,
        newStatus: ReportStatus.IN_PROGRESS,
        changedBy: 'admin-uuid',
      });
      expect(result).toEqual(updatedReport);
    });
  });

  describe('getStatusHistory', () => {
    it('HU-16: debe lanzar NotFoundException si el reporte no existe', async () => {
      reportRepository.findById.mockResolvedValue(null);

      await expect(service.getStatusHistory('no-existe')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('HU-16: debe retornar el historial de estados del reporte', async () => {
      const report = mockReport();
      const history = [
        {
          reportId: 'report-uuid-1',
          previousStatus: null,
          newStatus: ReportStatus.PENDING,
          changedBy: null,
        },
        {
          reportId: 'report-uuid-1',
          previousStatus: ReportStatus.PENDING,
          newStatus: ReportStatus.IN_PROGRESS,
          changedBy: 'admin-uuid',
        },
      ];
      reportRepository.findById.mockResolvedValue(report);
      statusLogRepo.find.mockResolvedValue(history as any);

      const result = await service.getStatusHistory('report-uuid-1');

      expect(reportRepository.findById).toHaveBeenCalledWith('report-uuid-1');
      expect(statusLogRepo.find).toHaveBeenCalledWith({
        where: { reportId: 'report-uuid-1' },
        order: { createdAt: 'ASC' },
      });
      expect(result).toEqual(history);
    });
  });

  describe('findMyReports', () => {
    it('HU-16: debe retornar solo los reportes del ciudadano', async () => {
      const reports = [mockReport(), mockReport({ id: 'report-uuid-2' })];
      reportRepository.findByCitizenId.mockResolvedValue(reports);

      const result = await service.findMyReports('citizen-uuid-1');

      expect(reportRepository.findByCitizenId).toHaveBeenCalledWith(
        'citizen-uuid-1',
      );
      expect(result).toEqual(reports);
    });
  });
});
