import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { MemoryPhoto } from './memory-photo.entity';

export interface ScrapbookElement {
  id: string;
  pageNumber: number;
  type: 'photo-ref' | 'text' | 'sticky' | 'quote' | 'sticker' | 'tape' | 'stamp';
  content: string;
  caption?: string;
  color?: string;
  style?: string;
  photoId?: string;
  x: number;
  y: number;
  rotation: number;
  zIndex: number;
}

@Entity('memories')
export class Memory {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column('uuid') userId: string;
  @Column({ length: 120 }) title: string;
  @Column({ type: 'text', default: '' }) caption: string;
  @Column({ type: 'text', default: '' }) imageUrl: string;
  @Column({ type: 'varchar', length: 20, default: '' }) memoryDate: string;
  @Column({ type: 'varchar', length: 100, default: '' }) location: string;
  @Column({ type: 'varchar', length: 32, default: 'daily' }) category: string;
  @Column({ type: 'varchar', length: 40, default: '' }) mood: string;
  @Column({ type: 'jsonb', default: () => "'[]'" }) tags: string[];
  @Column({ type: 'jsonb', default: () => "'[]'" }) scrapbookElements: ScrapbookElement[];
  @Column({ type: 'int', default: 0 }) extraSpreads: number;
  @Column({ default: false }) featured: boolean;
  @CreateDateColumn() createdAt: Date;

  @OneToMany(() => MemoryPhoto, (photo) => photo.memory, { cascade: true, eager: true })
  photos: MemoryPhoto[];
}
