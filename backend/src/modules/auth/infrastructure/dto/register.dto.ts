import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../../../users/domain/user.entity';

export class RegisterDto {
  @ApiProperty({ example: 'Juan Quispe' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'juan@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'MiContraseña1', minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({ enum: UserRole, default: UserRole.CITIZEN, required: false })
  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @ApiProperty({
    example: 'Z01',
    required: false,
    description: 'Código de zona del ciudadano (HU-02)',
  })
  @IsString()
  @IsOptional()
  zone?: string;

  @ApiProperty({
    example: '12345678',
    required: false,
    description: 'DNI del ciudadano',
  })
  @IsString()
  @IsOptional()
  dni?: string;
}
