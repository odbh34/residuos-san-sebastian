import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum RouteStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

@Entity('routes')
export class Route {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string | null;

  @Column({ type: 'uuid', nullable: true })
  zoneId: string | null;

  @Column({ type: 'date' })
  scheduledDate: string;

  @Column()
  scheduledTime: string;

  @Column({ type: 'enum', enum: RouteStatus, default: RouteStatus.PENDING })
  status: RouteStatus;

  @Column({ type: 'uuid', nullable: true })
  operatorId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
