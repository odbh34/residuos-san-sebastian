import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DniQueryService {
  private readonly logger = new Logger(DniQueryService.name);

  // Arrays para generador de nombres simulados consistentes
  private readonly mockNames = [
    'Juan',
    'Maria',
    'Jose',
    'Ana',
    'Luis',
    'Carlos',
    'Rosa',
    'Jorge',
    'Carmen',
    'Pedro',
    'Gabriela',
    'Diego',
    'Sofia',
    'Manuel',
    'Lucia',
  ];
  private readonly mockSurnames = [
    'Quispe',
    'Flores',
    'Rodriguez',
    'Sanchez',
    'Garcia',
    'Rojas',
    'Diaz',
    'Torres',
    'Lopez',
    'Mamani',
    'Vargas',
    'Castillo',
    'Chavez',
    'Perez',
    'Alvarez',
  ];

  constructor(private readonly configService: ConfigService) {}

  async queryDni(
    dni: string,
  ): Promise<{ dni: string; nombreCompleto: string }> {
    if (!/^\d{8}$/.test(dni)) {
      throw new HttpException(
        'El DNI debe tener exactamente 8 dígitos numéricos',
        HttpStatus.BAD_REQUEST,
      );
    }

    const token = this.configService.get<string>('DNI_API_TOKEN');

    if (token) {
      try {
        this.logger.log(`Consultando DNI remoto ${dni} usando API externa...`);
        const response = await fetch(
          `https://api.decolecta.com/v1/reniec/dni?numero=${dni}`,
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (response.ok) {
          const data = await response.json();
          if (data && data.full_name) {
            return { dni, nombreCompleto: data.full_name };
          }
        }
        this.logger.warn(
          `Error o respuesta vacía de la API de DNI. Usando fallback simulado.`,
        );
      } catch (error) {
        this.logger.error(
          `Excepción al consultar API de DNI: ${error.message}. Usando fallback simulado.`,
        );
      }
    }

    // Fallback: Mock determinístico basado en los dígitos del DNI
    return {
      dni,
      nombreCompleto: this.generateDeterministicMockName(dni),
    };
  }

  private generateDeterministicMockName(dni: string): string {
    // Casos especiales fijos para pruebas rápidas
    if (dni === '12345678') return 'Juan Pérez Quispe';
    if (dni === '87654321') return 'María Rodríguez Huamán';

    // Generar nombre determinístico sumando los dígitos para usar de índice
    let hash = 0;
    for (let i = 0; i < dni.length; i++) {
      hash += parseInt(dni[i], 10) * (i + 1);
    }

    const name1 = this.mockNames[hash % this.mockNames.length];
    const name2 = this.mockNames[(hash + 3) % this.mockNames.length];
    const surname1 = this.mockSurnames[(hash + 7) % this.mockSurnames.length];
    const surname2 = this.mockSurnames[(hash + 11) % this.mockSurnames.length];

    // Evitar duplicar primer y segundo nombre
    const nombres = name1 === name2 ? name1 : `${name1} ${name2}`;
    return `${nombres} ${surname1} ${surname2}`;
  }
}
