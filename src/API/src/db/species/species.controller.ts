import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { SpeciesService } from './species.service';

@Controller('species')
export class SpeciesController {
  constructor(private readonly speciesService: SpeciesService) {}
  @Get()
  findall() {
    return this.speciesService.findAll();
  }
  @Get(':name')
  async findOne(@Param('name') name: string) {
    const species = await this.speciesService.findByName(name);
    if (!species) {
      throw new NotFoundException('Species ${name} not found');
    }
  }
}
