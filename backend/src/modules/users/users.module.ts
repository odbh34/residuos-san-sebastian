import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './domain/user.entity';
import { UserRepository } from './infrastructure/user.repository';
import { UsersService } from './application/users.service';
import { UsersController } from './infrastructure/users.controller';
import { USER_REPOSITORY } from './domain/user.repository.interface';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [
    { provide: USER_REPOSITORY, useClass: UserRepository },
    UsersService,
  ],
  controllers: [UsersController],
  exports: [USER_REPOSITORY, UsersService],
})
export class UsersModule {}
