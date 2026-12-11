import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { repositoryMockFactory } from 'src/mocks';
import { ReferenceService } from './reference.service';
import { Reference } from './entities/reference.entity';

describe('Reference service', () => {
  let service: ReferenceService;
  let referenceRepositoryMock;
  let mockQueryBuilder;

  const expectedReferences = [
    new Reference(),
    new Reference(),
    new Reference(),
  ];

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        ReferenceService,
        {
          provide: getRepositoryToken(Reference),
          useFactory: repositoryMockFactory,
        },
      ],
    }).compile();

    service = module.get(ReferenceService);
    referenceRepositoryMock = module.get(getRepositoryToken(Reference));
    const createQueryBuilderMock = () => ({
      innerJoin: jest.fn().mockReturnThis(),
      distinct: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue(expectedReferences),
      getRawOne: jest.fn().mockResolvedValue({ count: '1000' }),
    });

    mockQueryBuilder = createQueryBuilderMock();
    const countQueryBuilder = createQueryBuilderMock();

    referenceRepositoryMock.createQueryBuilder = jest
      .fn()
      .mockReturnValueOnce(mockQueryBuilder)
      .mockReturnValueOnce(countQueryBuilder);
  });

  it('findOneById finds one by ID from the repository', async () => {
    const expectedReference = new Reference();
    referenceRepositoryMock.findOne = jest
      .fn()
      .mockResolvedValue(expectedReference);

    const result = await service.findOneById('123');
    expect(result).toEqual(expectedReference);
    expect(referenceRepositoryMock.findOne).toHaveBeenCalledWith({
      where: { id: '123' },
    });
  });

  it('findAll returns all samples', async () => {
    referenceRepositoryMock.find = jest
      .fn()
      .mockResolvedValue(expectedReferences);

    const result = await service.findAll();
    expect(result).toEqual(expectedReferences);
    expect(referenceRepositoryMock.find).toHaveBeenCalled();
  });

  it('save lets the database generate num_id', async () => {
    const ref: Partial<Reference> = { article_title: 'title123' };
    referenceRepositoryMock.save = jest.fn().mockResolvedValue(ref);

    await service.save(ref);

    expect(referenceRepositoryMock.save).toHaveBeenCalledWith(ref);
    expect(referenceRepositoryMock.query).not.toHaveBeenCalled();
  });

  it('findReferences returns page and count', async () => {
    const result = await service.findReferences(
      3,
      10,
      'author',
      'DESC',
      NaN,
      100,
      '',
    );
    expect(result.items).toEqual(expectedReferences);
    expect(result.total).toEqual(1000);
    expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(
      'LOWER(reference.author)',
      'lower_author',
    );
    expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
      'lower_author',
      'DESC',
    );
    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10);
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(3);
  });

  it('findReferences filters by startId', async () => {
    const result = await service.findReferences(
      3,
      10,
      'author',
      'DESC',
      10,
      null,
      '',
    );
    expect(result.items).toEqual(expectedReferences);
    expect(result.total).toEqual(1000);
    expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(
      'LOWER(reference.author)',
      'lower_author',
    );
    expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
      'lower_author',
      'DESC',
    );
    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10);
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(3);
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'reference.num_id >= :startId',
      expect.objectContaining({ startId: 10 }),
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(2);
  });

  it('findReferences filters by endId', async () => {
    const result = await service.findReferences(
      3,
      10,
      'author',
      'DESC',
      null,
      10,
      '',
    );
    expect(result.items).toEqual(expectedReferences);
    expect(result.total).toEqual(1000);
    expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(
      'LOWER(reference.author)',
      'lower_author',
    );
    expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
      'lower_author',
      'DESC',
    );
    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10);
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(3);
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'reference.num_id <= :endId',
      expect.objectContaining({ endId: 10 }),
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(2);
  });

  it('findReferences filters by textFilter', async () => {
    const result = await service.findReferences(
      3,
      10,
      'author',
      'DESC',
      null,
      null,
      'filter1',
    );
    expect(result.items).toEqual(expectedReferences);
    expect(result.total).toEqual(1000);
    expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(
      'LOWER(reference.author)',
      'lower_author',
    );
    expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
      'lower_author',
      'DESC',
    );
    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10);
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(3);
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'LOWER(reference.article_title) LIKE :textFilter',
      expect.objectContaining({ textFilter: '%filter1%' }),
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(2);
  });

  it('findReferences filters by combination', async () => {
    const result = await service.findReferences(
      3,
      10,
      'author',
      'DESC',
      10,
      100,
      'filter1',
    );
    expect(result.items).toEqual(expectedReferences);
    expect(result.total).toEqual(1000);
    expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(
      'LOWER(reference.author)',
      'lower_author',
    );
    expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
      'lower_author',
      'DESC',
    );
    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10);
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(3);
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'reference.num_id >= :startId',
      expect.objectContaining({ startId: 10 }),
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'reference.num_id <= :endId',
      expect.objectContaining({ endId: 100 }),
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'LOWER(reference.article_title) LIKE :textFilter',
      expect.objectContaining({ textFilter: '%filter1%' }),
    );
    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(4);
  });
});
