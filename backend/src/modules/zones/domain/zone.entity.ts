import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/** Turno de recolección: mañana, tarde o noche. */
export enum Shift {
  MORNING = 'morning',
  AFTERNOON = 'afternoon',
  NIGHT = 'night',
}

/** Representa una zona de recolección en la base de datos (tabla "zones"). */
@Entity('zones')
export class Zone {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  number: number;

  @Column()
  name: string;

  @Column()
  collectionDays: string;

  @Column()
  collectionTime: string;

  @Column({ type: 'enum', enum: Shift })
  shift: Shift;

  @Column({ type: 'text', array: true })
  neighborhoods: string[];

  @Column({ type: 'jsonb', nullable: true })
  geometry: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
