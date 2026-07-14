import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateReportDto } from './create-report.dto';

describe('CreateReportDto', () => {
  it('HU-16: debe rechazar latitude fuera de rango (-90 a 90)', async () => {
    const dto = plainToInstance(CreateReportDto, {
      latitude: 999,
      longitude: -71.9147,
    });
    const errors = await validate(dto);

    const latErrors = errors.find((e) => e.property === 'latitude');
    expect(latErrors).toBeDefined();
    expect(latErrors!.constraints).toHaveProperty('isLatitude');
  });

  it('HU-16: debe rechazar longitude fuera de rango (-180 a 180)', async () => {
    const dto = plainToInstance(CreateReportDto, {
      latitude: -13.5350,
      longitude: 999,
    });
    const errors = await validate(dto);

    const lngErrors = errors.find((e) => e.property === 'longitude');
    expect(lngErrors).toBeDefined();
    expect(lngErrors!.constraints).toHaveProperty('isLongitude');
  });

  it('HU-16: debe aceptar descripción de exactamente 300 caracteres', async () => {
    const dto = plainToInstance(CreateReportDto, {
      latitude: -13.5350,
      longitude: -71.9147,
      description: 'a'.repeat(300),
    });
    const errors = await validate(dto);

    const descErrors = errors.find((e) => e.property === 'description');
    expect(descErrors).toBeUndefined();
  });

  it('HU-16: debe rechazar descripción de 301 caracteres (excede el máximo)', async () => {
    const dto = plainToInstance(CreateReportDto, {
      latitude: -13.5350,
      longitude: -71.9147,
      description: 'a'.repeat(301),
    });
    const errors = await validate(dto);

    const descErrors = errors.find((e) => e.property === 'description');
    expect(descErrors).toBeDefined();
    expect(descErrors!.constraints).toHaveProperty('maxLength');
  });
});
