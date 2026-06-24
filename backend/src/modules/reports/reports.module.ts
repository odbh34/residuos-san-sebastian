import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Report } from './domain/report.entity';
import { ReportStatusLog } from './domain/report-status-log.entity';
import { ReportRepository } from './infrastructure/report.repository';
import { ReportsService } from './application/reports.service';
import { ReportsController } from './infrastructure/reports.controller';
import { REPORT_REPOSITORY } from './domain/report.repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([Report, ReportStatusLog])],
  providers: [
    { provide: REPORT_REPOSITORY, useClass: ReportRepository },
    ReportsService,
  ],
  controllers: [ReportsController],
})
export class ReportsModule {}
