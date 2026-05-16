import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';

export class CreateRouteDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsUUID()
  @IsOptional()
  zoneId?: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'scheduledDate debe ser YYYY-MM-DD' })
  scheduledDate: string;

  @Matches(/^\d{2}:\d{2}$/, { message: 'scheduledTime debe ser HH:mm' })
  scheduledTime: string;

  @IsUUID()
  @IsOptional()
  operatorId?: string;
}
