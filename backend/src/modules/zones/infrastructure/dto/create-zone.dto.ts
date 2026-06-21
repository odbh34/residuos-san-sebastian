import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Shift } from '../../domain/zone.entity';

export class CreateZoneDto {
  @IsInt()
  @Min(1)
  @Max(99)
  number: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  collectionDays: string;

  @IsString()
  @IsNotEmpty()
  collectionTime: string;

  @IsEnum(Shift)
  shift: Shift;

  @IsArray()
  @IsString({ each: true })
  neighborhoods: string[];

  @IsOptional()
  @IsObject()
  geometry?: Record<string, unknown>;
}
