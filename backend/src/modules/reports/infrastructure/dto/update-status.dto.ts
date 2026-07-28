import { IsEnum } from 'class-validator';
import { ReportStatus } from '../../domain/report.entity';

export class UpdateStatusDto {
  @IsEnum(ReportStatus, {
    message: 'Estado inválido: pendiente, en_proceso o resuelto',
  })
  status: ReportStatus;
}
