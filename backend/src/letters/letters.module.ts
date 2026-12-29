import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Letter } from './letter.entity';
import { LettersController } from './letters.controller';
import { LettersService } from './letters.service';

@Module({
  imports: [TypeOrmModule.forFeature([Letter])],
  controllers: [LettersController],
  providers: [LettersService],
  exports: [TypeOrmModule],
})
export class LettersModule {}
