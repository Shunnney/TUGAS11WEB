import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('coupons')
export class Coupon {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() emoji: string;
  @Column() title: string;
  @Column({ type: 'text', default: '' }) description: string;
  @Column({ default: false }) redeemed: boolean;
  @Column({ type: 'timestamptz', nullable: true }) redeemedAt: Date | null;
  @Index() @Column('uuid') userId: string;
  @CreateDateColumn() createdAt: Date;
}
