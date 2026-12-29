import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('letters')
export class Letter {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column('uuid') userId: string;
  @Column({ length: 140 }) prompt: string;
  @Column({ length: 140 }) title: string;
  @Column({ type: 'text' }) body: string;
  @Column({ type: 'varchar', length: 60, default: '' }) authorName: string;
  @Column({ type: 'varchar', length: 24, default: 'blush' }) envelopeTone: string;
  @Column({ type: 'varchar', length: 20, default: '' }) unlockDate: string;
  @Column({ default: false }) opened: boolean;
  @Column({ type: 'timestamptz', nullable: true }) openedAt: Date | null;
  @CreateDateColumn() createdAt: Date;
}
