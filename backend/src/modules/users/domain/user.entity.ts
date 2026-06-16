import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export enum UserRole {
  ADMIN = 'admin',
  OPERATOR = 'operator',
  CITIZEN = 'citizen',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.CITIZEN })
  role: UserRole;

  @Column({ nullable: true })
  zone: string | null;

  @Column({ unique: true, nullable: true })
  dni: string | null;

  @Column({ default: false })
  isVerified: boolean;

  @Column({ default: 0 })
  failedLoginAttempts: number;

  @Column({ nullable: true, type: 'timestamptz' })
  blockedUntil: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
