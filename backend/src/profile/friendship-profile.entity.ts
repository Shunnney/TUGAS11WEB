import { Column, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('friendship_profiles')
export class FriendshipProfile {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Index({ unique: true }) @Column('uuid') userId: string;
  @Column({ default: 'My Bestie' }) bestieName: string;
  @Column({ type: 'varchar', length: 20, default: '' }) friendshipStartDate: string;
  @Column({ type: 'varchar', length: 80, default: '' }) myCity: string;
  @Column({ type: 'varchar', length: 80, default: '' }) bestieCity: string;
  @Column({ type: 'varchar', length: 240, default: 'A little place for all our memories, dreams, and adventures together.' })
  motto: string;
  @Column({ type: 'text', default: '' }) myAvatarUrl: string;
  @Column({ type: 'text', default: '' }) bestieAvatarUrl: string;
  @UpdateDateColumn() updatedAt: Date;
}
