import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('calendar_events')
export class CalendarEvent {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column('uuid') userId: string;
  @Column({ length: 120 }) title: string;
  @Column({ type: 'varchar', length: 20 }) eventDate: string;
  @Column({ type: 'varchar', length: 12, default: '' }) eventTime: string;
  @Column({ type: 'varchar', length: 24, default: 'reminder' }) category: string;
  @Column({ type: 'text', default: '' }) notes: string;
  @CreateDateColumn() createdAt: Date;
}
