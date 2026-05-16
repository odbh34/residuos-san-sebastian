import { IsArray, IsUUID } from 'class-validator';

export class ReorderStopsDto {
  @IsArray()
  @IsUUID('all', { each: true })
  order: string[];
}
