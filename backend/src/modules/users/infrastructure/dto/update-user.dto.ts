import { IsEnum, IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../domain/user.entity';

export class UpdateUserRoleDto {
  @ApiProperty({ enum: UserRole, example: UserRole.OPERATOR })
  @IsEnum(UserRole)
  role: UserRole;
}

export class UpdateUserZoneDto {
  @ApiProperty({ example: 'Z01' })
  @IsString()
  @IsNotEmpty()
  zone: string;
}
