import type { IZoneRepository, CreateZoneDto, UpdateZoneDto } from '../../application/ports/IZoneRepository';
import type { Zone } from '../../domain/zone';
import axiosClient from '../http/axiosClient';

/** Implementación del repositorio de zonas que llama al backend con Axios. */
export class ZoneRepository implements IZoneRepository {
  /** Obtiene todas las zonas. */
  async findAll(): Promise<Zone[]> {
    const { data } = await axiosClient.get<Zone[]>('/zones');
    return data;
  }

  /** Obtiene una zona por su ID. */
  async findById(id: string): Promise<Zone> {
    const { data } = await axiosClient.get<Zone>(`/zones/${id}`);
    return data;
  }

  /** Crea una zona nueva en el backend. */
  async create(dto: CreateZoneDto): Promise<Zone> {
    const { data } = await axiosClient.post<Zone>('/zones', dto);
    return data;
  }

  /** Actualiza una zona existente. */
  async update(id: string, dto: UpdateZoneDto): Promise<Zone> {
    const { data } = await axiosClient.patch<Zone>(`/zones/${id}`, dto);
    return data;
  }

  /** Elimina una zona por su ID. */
  async delete(id: string): Promise<void> {
    await axiosClient.delete(`/zones/${id}`);
  }
}
