import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Species } from './entities/species.entity';
import { SpeciesService } from './species.service';
import { SpeciesResolver } from './species.resolver';
import { SpeciesController } from './species.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Species])],
  providers: [SpeciesService, SpeciesResolver],
  controllers: [SpeciesController],
  exports: [SpeciesService],
})
export class SpeciesModule {}
