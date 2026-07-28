import { Test, TestingModule } from '@nestjs/testing';
import { ReportsController } from './reports.controller';
import { ReportsService } from '../application/reports.service';
import { ReportStatus } from '../domain/report.entity';
import { UpdateStatusDto } from './dto/update-status.dto';
import { CreateReportDto } from './dto/create-report.dto';

const mockReport = {
  id: 'report-uuid-1',
  latitude: -13.535,
  longitude: -71.9147,
  photoUrl: 'https://cloudinary.com/test-photo.jpg',
  description: 'Restos de construcción',
  citizenId: 'citizen-uuid-1',
  status: ReportStatus.PENDING,
  createdAt: new Date(),
  updatedAt: new Date(),
};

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

describe('ReportsController', () => {
  let controller: ReportsController;
  let reportsService: jest.Mocked<ReportsService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [
        {
          provide: ReportsService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findMyReports: jest.fn(),
            updateStatus: jest.fn(),
            getStatusHistory: jest.fn(),
            getPhotoUrl: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ReportsController>(ReportsController);
    reportsService = module.get(ReportsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('HU-16: debe llamar a reportsService.create con el dto, citizenId y photo', async () => {
      const dto: CreateReportDto = { latitude: -13.535, longitude: -71.9147 };
      const req = { user: { id: 'citizen-uuid-1' } } as any;
      reportsService.create.mockResolvedValue(mockReport);

      const result = await controller.create(mockPhoto, dto, req);

      expect(reportsService.create).toHaveBeenCalledWith(
        dto,
        'citizen-uuid-1',
        mockPhoto,
      );
      expect(result).toBe(mockReport);
    });
  });

  describe('findAll', () => {
    it('HU-16: debe retornar todos los reportes', async () => {
      const reports = [mockReport, { ...mockReport, id: 'report-uuid-2' }];
      reportsService.findAll.mockResolvedValue(reports);

      const result = await controller.findAll();

      expect(reportsService.findAll).toHaveBeenCalled();
      expect(result).toEqual(reports);
    });
  });

  describe('findMy', () => {
    it('HU-16: debe retornar los reportes del usuario autenticado', async () => {
      const reports = [mockReport];
      const req = { user: { id: 'citizen-uuid-1' } } as any;
      reportsService.findMyReports.mockResolvedValue(reports);

      const result = await controller.findMy(req);

      expect(reportsService.findMyReports).toHaveBeenCalledWith(
        'citizen-uuid-1',
      );
      expect(result).toEqual(reports);
    });
  });

  describe('updateStatus', () => {
    it('HU-16: debe llamar a reportsService.updateStatus con id, status y admin id', async () => {
      const dto: UpdateStatusDto = { status: ReportStatus.IN_PROGRESS };
      const req = { user: { id: 'admin-uuid-1' } } as any;
      const updatedReport = { ...mockReport, status: ReportStatus.IN_PROGRESS };
      reportsService.updateStatus.mockResolvedValue(updatedReport);

      const result = await controller.updateStatus('report-uuid-1', dto, req);

      expect(reportsService.updateStatus).toHaveBeenCalledWith(
        'report-uuid-1',
        ReportStatus.IN_PROGRESS,
        'admin-uuid-1',
      );
      expect(result).toEqual(updatedReport);
    });
  });

  describe('getPhoto', () => {
    it('HU-16: debe redirigir a la URL de Cloudinary', async () => {
      const res = { redirect: jest.fn() } as any;
      reportsService.getPhotoUrl.mockResolvedValue(
        'https://cloudinary.com/test-photo.jpg',
      );

      await controller.getPhoto('report-uuid-1', res);

      expect(reportsService.getPhotoUrl).toHaveBeenCalledWith('report-uuid-1');
      expect(res.redirect).toHaveBeenCalledWith(
        'https://cloudinary.com/test-photo.jpg',
      );
    });
  });
});
