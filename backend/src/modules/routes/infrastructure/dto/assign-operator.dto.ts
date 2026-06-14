import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignOperatorDto {
  @ApiProperty({ description: 'ID del operador a asignar' })
  @IsUUID()
  operatorId: string;
}
