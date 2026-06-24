import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Report } from '../domain/report.entity';
import { IReportRepository } from '../domain/report.repository.interface';

@Injectable()
export class ReportRepository implements IReportRepository {
  constructor(
    @InjectRepository(Report)
    private readonly repo: Repository<Report>,
  ) {}

  findAll(): Promise<Report[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  findById(id: string): Promise<Report | null> {
    return this.repo.findOne({ where: { id } });
  }

  findByCitizenId(citizenId: string): Promise<Report[]> {
    return this.repo.find({
      where: { citizenId },
      order: { createdAt: 'DESC' },
    });
  }

  async create(data: Partial<Report>): Promise<Report> {
    const report = this.repo.create(data);
    return this.repo.save(report);
  }

  save(report: Report): Promise<Report> {
    return this.repo.save(report);
  }
}
