import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('countdowns')
export class Countdown {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column('uuid') userId: string;
  @Column({ length: 120 }) title: string;
  @Column({ type: 'varchar', length: 120, default: '' }) destination: string;
  @Column({ type: 'varchar', length: 20 }) targetDate: string;
  @Column({ type: 'text', default: '' }) description: string;
  @Column({ type: 'text', default: '' }) imageUrl: string;
  @Column({ type: 'varchar', length: 24, default: 'reunion' }) category: string;
  @Column({ default: false }) isPrimary: boolean;
  @CreateDateColumn() createdAt: Date;
}
