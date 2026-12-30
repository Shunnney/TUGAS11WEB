import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Memory } from './memory.entity';

@Entity('memory_photos')
export class MemoryPhoto {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column('uuid') memoryId: string;
  @Index() @Column('uuid') userId: string;
  @Column({ type: 'text' }) url: string;
  @Column({ type: 'varchar', length: 160, default: '' }) filename: string;
  @Column({ type: 'varchar', length: 240, default: '' }) caption: string;
  @Column({ type: 'varchar', length: 120, default: '' }) metaLabel: string;
  @Column({ type: 'int', nullable: true }) pageNumber: number | null;
  @Column({ type: 'int', default: 0 }) sortOrder: number;
  @CreateDateColumn() createdAt: Date;

  @ManyToOne(() => Memory, (memory) => memory.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'memoryId' })
  memory: Memory;
}
