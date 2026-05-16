import type { IZoneRepository } from '../../application/ports/IZoneRepository';
import type { Zone } from '../../domain/zone';
import axiosClient from '../http/axiosClient';

export class ZoneApiRepository implements IZoneRepository {
  async findAll(): Promise<Zone[]> {
    const { data } = await axiosClient.get<Zone[]>('/zones');
    return data;
  }

  async findById(id: string): Promise<Zone> {
    const { data } = await axiosClient.get<Zone>(`/zones/${id}`);
    return data;
  }
}
