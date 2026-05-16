import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Zone } from '../domain/zone.entity';
import { IZoneRepository } from '../domain/zone.repository.interface';

@Injectable()
export class ZoneRepository implements IZoneRepository {
  constructor(
    @InjectRepository(Zone)
    private readonly repo: Repository<Zone>,
  ) {}

  findAll(): Promise<Zone[]> {
    return this.repo.find({ order: { number: 'ASC' } });
  }

  findById(id: string): Promise<Zone | null> {
    return this.repo.findOne({ where: { id } });
  }

  findByNumber(number: number): Promise<Zone | null> {
    return this.repo.findOne({ where: { number } });
  }

  async create(data: Partial<Zone>): Promise<Zone> {
    const zone = this.repo.create(data);
    return this.repo.save(zone);
  }

  save(zone: Zone): Promise<Zone> {
    return this.repo.save(zone);
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}
