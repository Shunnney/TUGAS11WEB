import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('wishlist_items')
export class WishlistItem {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index() @Column('uuid') userId: string;
  @Column({ length: 120 }) title: string;
  @Column({ type: 'text', default: '' }) description: string;
  @Column({ type: 'varchar', length: 32, default: 'places' }) category: string;
  @Column({ type: 'text', default: '' }) imageUrl: string;
  @Column({ type: 'varchar', length: 60, default: '' }) estimatedBudget: string;
  @Column({ type: 'varchar', length: 16, default: 'medium' }) priority: string;
  @Column({ default: false }) completed: boolean;
  @Column({ type: 'timestamptz', nullable: true }) completedAt: Date | null;
  @CreateDateColumn() createdAt: Date;
}
