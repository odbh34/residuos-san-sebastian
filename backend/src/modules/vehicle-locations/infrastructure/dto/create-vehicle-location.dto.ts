import { IsNumber, IsUUID } from 'class-validator';

export class CreateVehicleLocationDto {
  @IsUUID()
  routeId: string;

  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;
}
