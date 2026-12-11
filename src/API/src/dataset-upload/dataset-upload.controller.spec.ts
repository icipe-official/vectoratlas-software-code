import { Test, TestingModule } from '@nestjs/testing';
import { DatasetUploadController } from './dataset-upload.controller';
import { DatasetUploadService } from './dataset-upload.service';

describe('DatasetUploadController', () => {
  let controller: DatasetUploadController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DatasetUploadController],
      providers: [DatasetUploadService],
    }).compile();

    controller = module.get<DatasetUploadController>(DatasetUploadController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
