import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

@Entity('adventures')
export class Adventure {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column('uuid') userId: string;
  @Column({ length: 120 }) title: string;
  @Column({ length: 120 }) destination: string;
  @Column({ type: 'varchar', length: 20, default: '' }) startDate: string;
  @Column({ type: 'varchar', length: 20, default: '' }) endDate: string;
  @Column({ type: 'varchar', length: 24, default: 'planned' }) status: string;
  @Column({ type: 'text', default: '' }) coverImage: string;
  @Column({ type: 'text', default: '' }) notes: string;
  @Column({ type: 'jsonb', default: () => "'[]'" }) checklist: ChecklistItem[];
  @CreateDateColumn() createdAt: Date;
}
