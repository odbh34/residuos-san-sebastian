import type { IZoneRepository, CreateZoneDto, UpdateZoneDto } from '../ports/IZoneRepository';

export const getAllZones = (repo: IZoneRepository) => () =>
  repo.findAll();

export const getZoneById = (repo: IZoneRepository) => (id: string) =>
  repo.findById(id);

export const createZone = (repo: IZoneRepository) => (dto: CreateZoneDto) =>
  repo.create(dto);

export const updateZone = (repo: IZoneRepository) => (id: string, dto: UpdateZoneDto) =>
  repo.update(id, dto);

export const deleteZone = (repo: IZoneRepository) => (id: string) =>
  repo.delete(id);
