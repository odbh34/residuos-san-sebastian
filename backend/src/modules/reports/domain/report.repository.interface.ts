import { Report } from './report.entity';

export interface IReportRepository {
  findAll(): Promise<Report[]>;
  findById(id: string): Promise<Report | null>;
  findByCitizenId(citizenId: string): Promise<Report[]>;
  create(data: Partial<Report>): Promise<Report>;
  save(report: Report): Promise<Report>;
}

export const REPORT_REPOSITORY = 'REPORT_REPOSITORY';
