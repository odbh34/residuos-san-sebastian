import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Zone } from '../domain/zone.entity';
import { IZoneRepository } from '../domain/zone.repository.interface';

/** Implementación del repositorio de zonas usando TypeORM. */
@Injectable()
export class ZoneRepository implements IZoneRepository {
  constructor(
    @InjectRepository(Zone)
    private readonly repo: Repository<Zone>,
  ) {}

  /** Devuelve todas las zonas ordenadas por número. */
  findAll(): Promise<Zone[]> {
    return this.repo.find({ order: { number: 'ASC' } });
  }

  /** Busca una zona por su ID. */
  findById(id: string): Promise<Zone | null> {
    return this.repo.findOne({ where: { id } });
  }

  /** Busca una zona por su número. */
  findByNumber(number: number): Promise<Zone | null> {
    return this.repo.findOne({ where: { number } });
  }

  /** Crea una zona nueva en la base de datos. */
  async create(data: Partial<Zone>): Promise<Zone> {
    const zone = this.repo.create(data);
    return this.repo.save(zone);
  }

  /** Guarda los cambios de una zona existente. */
  save(zone: Zone): Promise<Zone> {
    return this.repo.save(zone);
  }

  /** Elimina una zona por su ID. */
  async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }
}
