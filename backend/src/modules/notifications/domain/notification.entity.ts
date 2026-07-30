import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export enum NotificationType {
  ROUTE_ASSIGNED = 'route_assigned',
  ROUTE_STARTED = 'route_started',
  ROUTE_COMPLETED = 'route_completed',
  ROUTE_UNASSIGNED = 'route_unassigned',
  REPORT_STATUS_CHANGED = 'report_status_changed',
  VEHICLE_APPROACHING = 'vehicle_approaching',
  SCHEDULE_CHANGED = 'schedule_changed',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column()
  title: string;

  @Column({ nullable: true })
  body: string | null;

  @Column({ type: 'jsonb', nullable: true })
  data: Record<string, unknown> | null;

  @Column({ type: 'enum', enum: NotificationType, nullable: true })
  type: NotificationType | null;

  @Column({ type: 'uuid', nullable: true })
  relatedId: string | null;

  @Column({ default: false })
  isRead: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
