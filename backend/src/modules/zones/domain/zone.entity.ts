import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum Shift {
  MORNING = 'morning',
  AFTERNOON = 'afternoon',
  NIGHT = 'night',
}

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
