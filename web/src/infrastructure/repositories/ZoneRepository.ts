import type { IZoneRepository, CreateZoneDto, UpdateZoneDto } from '../../application/ports/IZoneRepository';
import type { Zone } from '../../domain/zone';
import axiosClient from '../http/axiosClient';

export class ZoneRepository implements IZoneRepository {
  async findAll(): Promise<Zone[]> {
    const { data } = await axiosClient.get<Zone[]>('/zones');
    return data;
  }

  async findById(id: string): Promise<Zone> {
    const { data } = await axiosClient.get<Zone>(`/zones/${id}`);
    return data;
  }

  async create(dto: CreateZoneDto): Promise<Zone> {
    const { data } = await axiosClient.post<Zone>('/zones', dto);
    return data;
  }

  async update(id: string, dto: UpdateZoneDto): Promise<Zone> {
    const { data } = await axiosClient.patch<Zone>(`/zones/${id}`, dto);
    return data;
  }

  async delete(id: string): Promise<void> {
    await axiosClient.delete(`/zones/${id}`);
  }
}
