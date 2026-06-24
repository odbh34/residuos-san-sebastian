import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { ReportStatus } from './report.entity';

@Entity('report_status_logs')
export class ReportStatusLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  reportId: string;

  @Column({ type: 'enum', enum: ReportStatus, nullable: true })
  previousStatus: ReportStatus | null;

  @Column({ type: 'enum', enum: ReportStatus })
  newStatus: ReportStatus;

  @Column({ nullable: true })
  changedBy: string;

  @CreateDateColumn()
  createdAt: Date;
}
