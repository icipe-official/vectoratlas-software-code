import { In } from 'typeorm';
import { Occurrence } from './entities/occurrence.entity';
import { OccurrenceService } from './occurrence.service';
import { OccurrenceResolver } from './occurrence.resolver';

describe('Occurrence organization attribution', () => {
  describe('OccurrenceService.findOccurrencesByIds', () => {
    it('loads the dataset and its organization for selected occurrences', async () => {
      const expectedOccurrences = [new Occurrence()];
      const repository = {
        find: jest.fn().mockResolvedValue(expectedOccurrences),
      };

      const service = Object.create(
        OccurrenceService.prototype,
      ) as OccurrenceService;

      (service as any).occurrenceRepository = repository;

      const result = await service.findOccurrencesByIds(['123', '456']);

      expect(result).toEqual(expectedOccurrences);
      expect(repository.find).toHaveBeenCalledWith({
        where: { id: In(['123', '456']) },
        relations: [
          'reference',
          'sample',
          'recordedSpecies',
          'bionomics',
          'dataset',
          'dataset.organization',
        ],
      });
    });
  });

  describe('OccurrenceResolver.getOrganization', () => {
    const resolver = Object.create(
      OccurrenceResolver.prototype,
    ) as OccurrenceResolver;

    it('returns the organization associated with the occurrence dataset', () => {
      const organization = {
        id: 'org-123',
        name: 'Test Organization',
        logo: 'test-logo.webp',
        website: 'https://example.org',
      };

      const parent = {
        dataset: { organization },
      } as any;

      expect(resolver.getOrganization(parent)).toBe(organization);
    });

    it('returns null when the occurrence has no organization', () => {
      expect(resolver.getOrganization({ dataset: null } as any)).toBeNull();
    });
  });
});
