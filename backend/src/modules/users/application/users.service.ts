import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { USER_REPOSITORY } from '../domain/user.repository.interface';
import type { IUserRepository } from '../domain/user.repository.interface';
import { UserRole } from '../domain/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
  ) {}

  async findAll() {
    const users = await this.userRepository.findAll();
    return users.map(({ password: _pw, ...u }) => u);
  }

  async findById(id: string) {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    const { password: _pw, ...result } = user;
    return result;
  }

  async updateRole(id: string, role: UserRole) {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    user.role = role;
    const saved = await this.userRepository.save(user);
    const { password: _pw, ...result } = saved;
    return result;
  }

  async updateZone(id: string, zone: string) {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    user.zone = zone;
    const saved = await this.userRepository.save(user);
    const { password: _pw, ...result } = saved;
    return result;
  }

  async delete(id: string): Promise<void> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException('Usuario no encontrado');
    await this.userRepository.delete(id);
  }
}
