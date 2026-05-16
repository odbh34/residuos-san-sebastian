import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateRouteStopDto {
  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsString()
  @IsOptional()
  label?: string;
}
