import type { IZoneRepository } from '../ports/IZoneRepository';

export const getAllZones = (repo: IZoneRepository) => () =>
  repo.findAll();

export const getZoneById = (repo: IZoneRepository) => (id: string) =>
  repo.findById(id);
