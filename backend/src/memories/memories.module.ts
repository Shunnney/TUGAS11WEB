import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MemoriesController } from './memories.controller';
import { MemoriesService } from './memories.service';
import { MemoryPhoto } from './memory-photo.entity';
import { Memory } from './memory.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Memory, MemoryPhoto])],
  controllers: [MemoriesController],
  providers: [MemoriesService],
  exports: [TypeOrmModule],
})
export class MemoriesModule {}
