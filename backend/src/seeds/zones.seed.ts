import 'reflect-metadata';
import 'dotenv/config';
import { AppDataSource } from '../data-source';
import { Zone, Shift } from '../modules/zones/domain/zone.entity';

interface ZoneSeed {
  number: number;
  name: string;
  collectionDays: string;
  collectionTime: string;
  shift: Shift;
  neighborhoods: string[];
  geometry?: Record<string, unknown>;
}

const ZONES: ZoneSeed[] = [
  {
    number: 1,
    name: 'Zona 01',
    collectionDays: 'Lunes, Jueves',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Kari Grande', 'Jardines del Inca', 'Las Salineras', 'Tambobamba',
      'Inmaculada Concepcion', 'Señor de Animas', 'America', 'America II',
      'Junta de Propietarios Pungahuaycco', 'Las Lomas', 'Selva Alegre',
      'Marcapata', 'Junta de Propietarios Virgen del Carmen',
      'Condominio Orquideas del Sol', 'Yanacora Alta', 'Villa Yacanora',
      'San Agustin Yacanora', 'Niño de Praga', 'Yuncaypata', 'Yacamura',
      'Magisterial Sute 8', 'Campiña B', 'Campiña A', 'La Campiña',
      'Urb. Los Licenciados Fuerzas Armadas',
      'Junta de Propietarios Independientes Jose Olaya', 'Cercado Pata',
    ],
  },
  {
    number: 2,
    name: 'Zona 02',
    collectionDays: 'Martes, Viernes',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'San Sebastian', 'Jose Olaya', 'Pachacona', 'Villa Ecologica',
      'Los Olivos', 'Muyopata', 'Urb. Campiña Alta', 'Quinta Vallecito',
      'Campiña Alta', 'Campiña Baja', 'Pachacamayo', 'Los Reales del Bosque',
      'Villa Allpaorccona', 'Pachacuteq A', 'Grupo 8', 'Pachacutec Alpaorcona',
      'Vallecito', 'Villa Perla', 'Miguel Grau', 'Francisco Bolognesi',
      'Villa el Sol', 'Sol de los Andes', 'Los Angeles', 'Predio Minasmocco',
      'Qapac Moqo', 'Barranquilla', 'Los Rosales', 'Los Claveles', 'Sicllapata',
      'Bellavista', 'Urb. Flor de la Kantuta', 'Cuychipata',
    ],
  },
  {
    number: 3,
    name: 'Zona 03',
    collectionDays: 'Miercoles, Sabado',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'San Juan', 'San Jose', 'Aguilas de Oro', 'Señor de Huanta',
      'Ciudad Nueva', 'Las Lomas', 'La Quebrada', 'Alto Mirador', 'La Union',
      'Cerro Colorado', 'Chaska Ccahuarina', 'Choferes II', 'Marcachayoc',
      'Nuevo Amanecer', 'Sumaq Soncco', 'Los Andenes', 'Villa Esperanza',
      'La Meseta', '3 de Mayo', 'Daniel Carrion', 'Sacsacata', 'Jerusalen',
      'Villa Mirador', 'Villa Celeste', 'San Luis Vallejo Santoni', 'Ladrillera',
      'Diego Quispe Ttito', 'Choferes I', 'Praderas del Inca', 'Minka',
      'Perol Huayco', 'Los Sauces de la Pradera', 'Los Andes',
    ],
  },
  {
    number: 4,
    name: 'Zona 04',
    collectionDays: 'Miercoles, Sabado',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Camino Real', 'Villa Real', 'Arco Iris', 'Mirador Pachakutec',
      'Pachacutec B', 'Daniel Estrada', 'Villa San Pedro Mirador',
      'Francisco de Asis de Huanccara', 'Camino Blanco', 'Orion K\'awarina',
      'Villa Hermosa', 'Sumaq Wasi', 'Villa Hermoza Alta', 'Villa Sebastiana',
      'Los Portales del Inka', 'Santo Tomas', 'La Victoria Alto Qosqo',
      'Hermoso Paisaje', 'Villa el Mirador Acomayo', 'Buena Fortuna',
      'Raices de Alto Qosqo', 'Mirador Cuatro Suyos Fracciones',
      'Tres de Mayo Las Lozadas', 'Mirador Nihuas', 'Moises Barrera',
      'Mi Futuro', 'Villa la Florida', 'Estrella de David', 'Huayna Ccapac',
      'Botiquillayoc', 'Mirador Cuatro Suyos Fraccion A', 'Bella la Parada',
      'Balcon del Cielo', 'Portada del Sol', 'Asoc. Quinta Jardin San Nicolas',
      'Miraflores', 'JPV Casa Tipo Granja Confraternidad', 'Virgen del Carmen',
      'Asoc. Agricola Piedra Dorada', 'Villa Convenciana', 'Los Claveles',
      'Inticcahuarina', 'Micaela Pompilla', 'Villa Jardin Metodistas del Cusco',
      'Sol Naciente', 'Sr. de los Temblores', 'Las Tres Conquistas', 'Villa Rosal',
    ],
  },
  {
    number: 5,
    name: 'Zona 05',
    collectionDays: 'Lunes, Jueves',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Ununchis', 'Republica de Francia', 'Villa Progreso',
      'Mirador Santa Rosa de Lima', 'San Miguel II', 'San Miguel I',
      'Los Salvadores', 'Atahuallpa',
    ],
  },
  {
    number: 6,
    name: 'Zona 06',
    collectionDays: 'Lunes, Jueves',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Sol de Oro', 'Coviduc', 'Urb. Villa los Proceres',
      'Asoc. de Vivienda Residencial Luceros del Amanecer',
      'Tenerias Santutis Chico', 'Modelo',
      'Magisterial Sutep Clorinda Matto de Turner', 'La Planicie',
      'Urb. Cachimayo', 'Luzmila del Solar', 'Tipo Huerta Santa Maria',
    ],
  },
  {
    number: 7,
    name: 'Zona 07',
    collectionDays: 'Lunes, Jueves',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Ca. Francisco Tupac Amaru', 'Ca. Mariano Castro',
      'Santa Rosa de Guardia Civil', 'Urb. Tupac Amaru', 'Las Orquideas',
      'Via Expresa Enaco', 'Calles Aledaños a Urb. Tupac Amaru', 'Comite 4',
      'Via Expresa Emp. Palomino', 'Urb. Cachimayo II', 'Urb. Pueblo Libertador',
      'Monterrey',
    ],
  },
  {
    number: 8,
    name: 'Zona 08',
    collectionDays: 'Martes, Viernes',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Vista Panoramica', 'San Hilarion', 'Proceres de San Sebastian',
      'Alto Qosqo', 'Altura Bosque', 'Los Nietos de Quispe Roca',
      'San Valentin', 'Floresta del Inca', 'Final de Arco Iris',
      'El Porvenir de Tahuantinsuyo', 'Calles Aledañas',
    ],
  },
  {
    number: 9,
    name: 'Zona 09',
    collectionDays: 'Miercoles, Sabado',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Paraiso de Fatima', 'Belen', 'Virgen del Carmen',
      'Via de Evitamiento de Bajada', 'Uvima 7', 'Uvima 5', 'Fernandez',
      'Posada del Inca', 'Villa la Victoria',
    ],
  },
  {
    number: 10,
    name: 'Zona 10',
    collectionDays: 'Martes, Viernes',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Santa Rosa y Calles Aledanas', 'Tres Cruces', 'El Hogar',
      'Los Perales', 'Urb. Vista Alegre',
    ],
  },
  {
    number: 11,
    name: 'Zona 11',
    collectionDays: 'Miercoles, Sabado',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Los Frutales', 'Virgen del Carmen', 'Fedetac', 'Tambo de Oro',
      'Munay', 'Las Joyas', 'Covituc', 'Uvima I', 'Illari', 'El Eden',
      'Simon Herrera', 'Corde Cusco', 'Tambo de Oro',
    ],
  },
  {
    number: 12,
    name: 'Zona 12',
    collectionDays: 'Martes, Viernes',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Junta de Propietarios Surihuaylla Grande', 'Los Nogales', 'Las Orquideas',
      'Las Begonias', 'Francisco Palao', 'Los Rosales',
      'C.H. Hilario Mendivil II Etapa', 'Surihuaylla', 'San Luis',
      'Calles Aledañas a Surihuaylla',
    ],
  },
  {
    number: 13,
    name: 'Zona 13',
    collectionDays: 'Lunes, Jueves',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Agua Buena', 'Patron San Sebastian', 'Fedetrac', 'Villa Mollecito',
      'Calles Aledañas',
    ],
  },
  {
    number: 14,
    name: 'Zona 14',
    collectionDays: 'Martes, Viernes',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Wimpillay', 'Alto Wimpillay', 'AA.HH. Señor de Wimpillay',
      'Ciudad de Diso', 'Sr. de Ccoylloriti', 'Retamayoc',
      'Hijos de Wimpillay el Porvenir', 'Villa Zarate', 'AA.HH. Wimpillay',
      'Cesar Vallejo', 'Villa Paraiso', 'Sol de America', 'Calles Aledañas',
    ],
  },
  {
    number: 15,
    name: 'Zona 15',
    collectionDays: 'Miercoles, Sabado',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Santa Beatriz', 'Comunidad Tankarpata', 'La Molina', 'Aciaas',
      'Virgen de Natividad', 'Sal Silverio', 'Los Laureles', 'Los Zorsales',
      'Mirador', 'Tulquipata', 'Uvima IV', 'Niño Manuelito', 'Qosqo Runas',
      'Manlares', 'Tulipanes', 'San Francisco', 'Livia Loayza', 'Santos',
      'Ciudad de Dios', 'Sr. de Ccoylloriti', 'Retamayoc', 'San Camilo',
    ],
  },
  {
    number: 16,
    name: 'Zona 16',
    collectionDays: 'Martes, Viernes',
    collectionTime: '06:00',
    shift: Shift.MORNING,
    neighborhoods: [
      'Los Perales', 'Cooperativa Vista Alegre', 'Las Palmeras', 'Quispiquilla',
      'Pumachupan', 'El Trebol', 'Naciones Unidas', 'Moyopata', 'Wispampa',
      'Via Expresa',
    ],
  },
  {
    number: 17,
    name: 'Zona 17',
    collectionDays: 'Martes, Viernes',
    collectionTime: '20:00',
    shift: Shift.NIGHT,
    neighborhoods: ['San Antonio'],
  },
];

/** Crea las 17 zonas de recolección en la base de datos si no existen. */
async function seedZones() {
  console.log('Conectando a la base de datos...');
  await AppDataSource.initialize();

  const repo = AppDataSource.getRepository(Zone);
  let created = 0;
  let skipped = 0;

  for (const data of ZONES) {
    const existing = await repo.findOne({ where: { number: data.number } });
    if (existing) {
      console.log(`  [omitida]  Zona ${data.number} — ya existe`);
      skipped++;
      continue;
    }
    await repo.save(repo.create(data));
    console.log(`  [creada]   Zona ${data.number} — ${data.name}`);
    created++;
  }

  console.log(`\nSeed de zonas completado: ${created} creadas, ${skipped} omitidas.`);
  await AppDataSource.destroy();
}

seedZones().catch((err: unknown) => {
  console.error('Error en seed de zonas:', err);
  process.exit(1);
});
