import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Adventure } from './adventure.entity';
import { AdventuresController } from './adventures.controller';
import { AdventuresService } from './adventures.service';

@Module({
  imports: [TypeOrmModule.forFeature([Adventure])],
  controllers: [AdventuresController],
  providers: [AdventuresService],
  exports: [TypeOrmModule],
})
export class AdventuresModule {}
