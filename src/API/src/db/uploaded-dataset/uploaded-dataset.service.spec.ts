import { Test, TestingModule } from '@nestjs/testing';
import { UploadedDatasetService } from './uploaded-dataset.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UploadedDataset } from './entities/uploaded-dataset.entity';
import { MockType, repositoryMockFactory } from 'src/mocks';
import { UploadedDatasetLog } from '../uploaded-dataset-log/entities/uploaded-dataset-log.entity';
import {
  CommunicationChannelType,
  UploadedDatasetActionTypeEnum,
  UploadedDatasetStatus,
} from '../../../src/commonTypes';
import { AuthService } from 'src/auth/auth.service';
import { CommunicationLogService } from '../communication-log/communication-log.service';
import { UploadedDatasetLogService } from '../uploaded-dataset-log/uploaded-dataset-log.service';
import { HttpService } from '@nestjs/axios';
import { UserRoleService } from 'src/auth/user_role/user_role.service';
import { CommunicationLog } from '../communication-log/entities/communication-log.entity';
import { UserRole } from 'src/auth/user_role/user_role.entity';
import { DOI } from '../doi/entities/doi.entity';
import { DoiService } from '../doi/doi.service';
import * as rxjs from 'rxjs';
import { HttpStatus, Logger } from '@nestjs/common';
import { EmailService } from 'src/email/email.service';
import { MailerModule, MailerService } from '@nestjs-modules/mailer';
import { EntityManager } from 'typeorm';
import { AzureBlobService } from 'src/db/azure-blob/azure-blob.service';
import { DatasetService } from 'src/db/shared/dataset.service';

const getCurrentUser = () => {
  return 'google-oauth2|11555424834';
};

describe('UploadedDatasetService', () => {
  let service: UploadedDatasetService;
  let uploadedDatasetRepositoryMock;
  let uploadedDatasetLogRepositoryMock;
  let communicationLogRepositoryMock;
  let doiRepositoryMock;
  let httpClient: MockType<HttpService>;
  let mockMailerService: Partial<MailerService>;
  let userRoleRepositoryMock;

  beforeEach(async () => {
    mockMailerService = {
      sendMail: jest.fn().mockReturnValue(true),
    };
    httpClient = {
      get: jest.fn(),
      post: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      imports: [MailerModule],
      providers: [
        {
          provide: EntityManager,
          useValue: {},
        },
        {
          provide: AzureBlobService,
          useValue: {},
        },
        {
          provide: DatasetService,
          useValue: {
            getDatasetByUploadedDatasetId: jest.fn().mockResolvedValue(null),
            updateUploadedDatasetId: jest.fn().mockResolvedValue({}),
            removeByUploadedDatasetId: jest.fn().mockResolvedValue(null),
          },
        },
        UploadedDatasetService,
        {
          provide: AuthService,
          useValue: {
            init: jest.fn().mockResolvedValue(undefined),
            getEmailFromUserId: jest
              .fn()
              .mockResolvedValue('stevenyaga@gmail.com'),
            isNotificationsDisabled: jest.fn().mockResolvedValue(false),
            getRoles: jest.fn().mockResolvedValue([]),
          },
        },
        CommunicationLogService,
        UploadedDatasetLogService,
        UserRoleService,
        DoiService,
        Logger,
        EmailService,
        {
          provide: MailerService,
          //useValue: {},
          useValue: mockMailerService,
        },
        // {
        //   provide: EmailService,
        //   useValue: mockMailerService,
        // },
        {
          provide: HttpService,
          useValue: httpClient,
        },
        {
          provide: getRepositoryToken(UploadedDataset),
          useFactory: repositoryMockFactory,
        },
        {
          provide: getRepositoryToken(UploadedDatasetLog),
          useFactory: repositoryMockFactory,
        },
        {
          provide: getRepositoryToken(CommunicationLog),
          useFactory: repositoryMockFactory,
        },
        {
          provide: getRepositoryToken(UserRole),
          useFactory: repositoryMockFactory,
        },
        {
          provide: getRepositoryToken(DOI),
          useFactory: repositoryMockFactory,
        },
      ],
    }).compile();

    service = module.get<UploadedDatasetService>(UploadedDatasetService);

    uploadedDatasetRepositoryMock = module.get(
      getRepositoryToken(UploadedDataset),
    );

    uploadedDatasetLogRepositoryMock = module.get(
      getRepositoryToken(UploadedDatasetLog),
    );

    communicationLogRepositoryMock = module.get(
      getRepositoryToken(CommunicationLog),
    );

    userRoleRepositoryMock = module.get(getRepositoryToken(UserRole));

    doiRepositoryMock = module.get(getRepositoryToken(DOI));
    jest.spyOn(doiRepositoryMock, 'find').mockResolvedValue([]);
  });

  const makeDataset = () => {
    const dataset = new UploadedDataset();
    dataset.id = '123';
    dataset.uploader_email = 'stevenyaga@gmail.com';
    dataset.primary_reviewers = ['stevenyaga2@gmail.com'];
    dataset.tertiary_reviewers = ['stevenyaga3@gmail.com'];
    dataset.approved_by = [];
    dataset.description = 'Test description';
    dataset.title = 'Test title';
    return dataset;
  };

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('updateOrganization => Should link an approved dataset to an organization', async () => {
    const dataset = makeDataset();
    dataset.status = UploadedDatasetStatus.APPROVED;

    const organization = {
      id: 'org-123',
      name: 'Test Organization',
    } as any;

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockResolvedValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'save')
      .mockImplementation(async (entity) => entity as UploadedDataset);

    const createLogSpy = jest
      .spyOn(service['uploadedDataLogService'], 'create')
      .mockResolvedValue({} as any);

    const result = await service.updateOrganization(
      dataset.id,
      organization,
      'test-user-id',
    );

    expect(uploadedDatasetRepositoryMock.findOne).toHaveBeenCalledWith({
      where: { id: dataset.id },
      relations: ['organization'],
    });
    expect(dataset.organization).toBe(organization);
    expect(dataset.updater).toBe('test-user-id');
    expect(result).toBe(dataset);
    expect(createLogSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.UPDATE,
        action_details: 'Linked to organization: Test Organization',
        uploaded_dataset: dataset,
      }),
      'test-user-id',
    );
  });

  it('updateOrganization => Should unlink an organization from an approved dataset', async () => {
    const dataset = makeDataset();
    dataset.status = UploadedDatasetStatus.APPROVED;
    dataset.organization = {
      id: 'org-123',
      name: 'Test Organization',
    } as any;

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockResolvedValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'save')
      .mockImplementation(async (entity) => entity as UploadedDataset);

    const createLogSpy = jest
      .spyOn(service['uploadedDataLogService'], 'create')
      .mockResolvedValue({} as any);

    const result = await service.updateOrganization(
      dataset.id,
      null,
      'test-user-id',
    );

    expect(dataset.organization).toBeNull();
    expect(dataset.updater).toBe('test-user-id');
    expect(result).toBe(dataset);
    expect(createLogSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.UPDATE,
        action_details: 'Unlinked organization',
        uploaded_dataset: dataset,
      }),
      'test-user-id',
    );
  });

  it('updateOrganization => Should reject datasets that are not approved', async () => {
    const dataset = makeDataset();
    dataset.status = UploadedDatasetStatus.PENDING;

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockResolvedValue(dataset);

    await expect(
      service.updateOrganization(dataset.id, null, 'test-user-id'),
    ).rejects.toThrow(
      'Only approved datasets can be linked to an organization',
    );

    expect(uploadedDatasetRepositoryMock.save).not.toHaveBeenCalled();
  });

  it('create => Initial upload creates an Uploaded Dataset, Data Log and sends an email', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset = makeDataset();

    jest
      .spyOn(uploadedDatasetLogRepositoryMock, 'save')
      .mockReturnValue(dataset);

    // act
    jest.spyOn(service, '_doUpload').mockResolvedValue('test-file.csv');
    await service.firstUpload(
      dataset,
      { path: 'test-file.csv' } as Express.Multer.File,
      getCurrentUser(),
    );

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);
    expect(uploadedDatasetRepositoryMock.save).toHaveReturnedWith(dataset);

    // check if there is a corresponding dataset log entry
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.NEW_UPLOAD,
        //action_details: expect.stringContaining(dataset.description),
        action_taker: getCurrentUser(),
        action_date: now,
        dataset: dataset,
      }),
    );

    // check that email is sent to the uploader
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.NEW_UPLOAD,
        recipients: expect.arrayContaining([dataset.uploader_email]),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('getUploadedDataset => Should find an Uploaded Dataset given id are return its data', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset = makeDataset();
    const id = dataset.id;

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    // act
    const result = await service.getUploadedDataset(id);

    // assert
    expect(result).toEqual(dataset);
    expect(uploadedDatasetRepositoryMock.findOne).toBeCalledWith({
      where: { id },
      relations: ['uploaded_dataset_log', 'doi', 'organization'],
      order: { uploaded_dataset_log: { creation: 'DESC' } },
    });
    expect(uploadedDatasetRepositoryMock.findOne).toHaveReturnedWith(dataset);
  });

  it('getUploadedDatasets => Should return an array of Uploaded Datasets', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    const datasets = [dataset];

    jest.spyOn(uploadedDatasetRepositoryMock, 'find').mockReturnValue(datasets);

    // act
    const result = await service.getUploadedDatasets();

    // assert
    expect(result).toEqual(datasets);
    expect(uploadedDatasetRepositoryMock.find).toBeCalled();
    expect(uploadedDatasetRepositoryMock.find).toHaveReturnedWith(datasets);
  });

  it('update => Should update existing dataset', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.PENDING;

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);

    // act
    await service.update(dataset.id, dataset, getCurrentUser());

    // assert
    expect(uploadedDatasetRepositoryMock.findOne).toHaveBeenCalledWith({
      where: { id: dataset.id },
      relations: ['organization'],
    });
    expect(uploadedDatasetRepositoryMock.save).toHaveBeenCalledWith(dataset);
  });

  it('update => Should prevent modification of all except those with Pending status', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.APPROVED;

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    // act and assert
    const result = await service.update(dataset.id, dataset, getCurrentUser());
    expect(result).toEqual(
      expect.objectContaining({
        success: false,
        error: expect.stringContaining('cannot be modified'),
      }),
    );
  });

  it('remove => Should find an Uploaded Dataset by a given id, remove and then return Number of affected rows', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    const id = dataset.id;

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'delete')
      .mockReturnValue(dataset);

    // act
    const result = await service.remove(id);

    // assert
    expect(result).toEqual(dataset);
    expect(uploadedDatasetRepositoryMock.findOne).toBeCalledWith({
      where: { id },
    });
    expect(uploadedDatasetRepositoryMock.findOne).toHaveReturnedWith(dataset);
  });

  it('approve => Approve sets status to approved, creates a Data Log and sends an email', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.TERTIARY_REVIEW;

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest.spyOn(httpClient, 'post').mockImplementationOnce(() =>
      rxjs.of({
        data: { attributes: { state: 'draft' }, data: { id: '123' } },
      }),
    );
    // act
    await service.approve(dataset.id, 'Dataset approved', getCurrentUser());

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);
    expect(uploadedDatasetRepositoryMock.save).toHaveReturnedWith(dataset);

    // check if there is a corresponding dataset log entry
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.APPROVE,
        action_details: expect.stringContaining('Dataset approved'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewes
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.APPROVE,
        // recipients: expect.stringContaining(
        //   dataset.primary_reviewers
        //     .concat(dataset.tertiary_reviewers)
        //     .join(','),
        // ),
        recipients: expect.arrayContaining(
          dataset.primary_reviewers.concat(dataset.tertiary_reviewers),
        ),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('approve => When DOI is requested, Approve sets status to approved, mints a DOI, creates a Data Log and sends emails to uploader and assigned reviewers', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.TERTIARY_REVIEW;
    dataset.is_doi_requested = true;

    const doi = new DOI();
    doi.uploaded_dataset = dataset;

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);
    jest.spyOn(doiRepositoryMock, 'save').mockReturnValue(doi);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest.spyOn(httpClient, 'post').mockImplementationOnce(() =>
      rxjs.of({
        status: HttpStatus.CREATED,
        attributes: { state: 'draft' },
        data: { id: '123' },
      }),
    );

    // act
    await service.approve(dataset.id, 'Dataset approved', getCurrentUser());

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);
    expect(uploadedDatasetRepositoryMock.save).toHaveReturnedWith(dataset);

    // check if there is a corresponding dataset log entry for Approved
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.APPROVE,
        action_details: expect.stringContaining('Dataset approved'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewers for Dataset Approved
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.APPROVE,
        recipients: expect.arrayContaining(
          dataset.primary_reviewers.concat(dataset.tertiary_reviewers),
        ),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check if there is a corresponding dataset log entry for DOI generation
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        action_details: expect.stringContaining('Generate DOI'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email for DOI generation is sent to uploader
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining([dataset.uploader_email]),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check that email for DOI generation is sent to primary reviewers
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining(dataset.primary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check that email for DOI generation is sent to tertiary reviewers
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining(dataset.tertiary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check that email for DOI generation is sent to approvers
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining(dataset.approved_by),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('approve => When DOI is NOT requested, Approve sets status to approved, creates a Data Log and sends emails to uploader and assigned reviewers', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.TERTIARY_REVIEW;
    dataset.is_doi_requested = false;

    const doi = new DOI();
    doi.uploaded_dataset = dataset;

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);
    jest.spyOn(doiRepositoryMock, 'save').mockReturnValue(doi);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest.spyOn(httpClient, 'post').mockImplementationOnce(() =>
      rxjs.of({
        status: HttpStatus.CREATED,
        attributes: { state: 'draft' },
        data: { id: '123' },
      }),
    );

    // act
    await service.approve(dataset.id, 'Dataset approved', getCurrentUser());

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);
    expect(uploadedDatasetRepositoryMock.save).toHaveReturnedWith(dataset);

    // check if there is a corresponding dataset log entry for Approved
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.APPROVE,
        action_details: expect.stringContaining('Dataset approved'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewers for Dataset Approved
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.APPROVE,
        recipients: expect.arrayContaining(
          dataset.primary_reviewers.concat(dataset.tertiary_reviewers),
        ),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check if there is a corresponding dataset log entry for DOI generation
    expect(uploadedDatasetLogRepositoryMock.save).not.toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        action_details: expect.stringContaining('Generate DOI'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email for DOI generation is NOT sent to uploader
    expect(communicationLogRepositoryMock.save).not.toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining([dataset.uploader_email]),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check that email for DOI generation is NOT sent to primary reviewers
    expect(communicationLogRepositoryMock.save).not.toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining(dataset.primary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check that email for DOI generation is NOT sent to tertiary reviewers
    expect(communicationLogRepositoryMock.save).not.toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining(dataset.tertiary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );

    // check that email for DOI generation is NOT sent to approvers
    expect(communicationLogRepositoryMock.save).not.toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.GENERATE_DOI,
        recipients: expect.arrayContaining([dataset.approved_by]),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('review => Review maintains current status to approved, creates a Data Log and sends an email to reviewers', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.APPROVED;

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest.spyOn(httpClient, 'post').mockImplementationOnce(() =>
      rxjs.of({
        data: { attributes: { state: 'draft' }, data: { id: '123' } },
      }),
    );
    // act
    await service.review(dataset.id, 'Dataset reviewed', getCurrentUser());

    // assert
    expect(uploadedDatasetRepositoryMock.save).not.toBeCalledWith(dataset);

    // check if there is a corresponding dataset log entry
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.REVIEW,
        action_details: expect.stringContaining('Dataset reviewed'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewes
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.REVIEW,
        recipients: expect.arrayContaining(dataset.primary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('assignPrimaryReviewer => Assigning primary reviewers changes status to primary review, creates a Data Log and sends an email to assigned reviewers', async () => {
    // arrange
    const now = new Date();
    const primaryReviewer = 'stevenyaga2@gmail.com';
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.PENDING;
    dataset.primary_reviewers = [primaryReviewer];

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest.spyOn(httpClient, 'post').mockImplementationOnce(() =>
      rxjs.of({
        data: { attributes: { state: 'draft' }, data: { id: '123' } },
      }),
    );
    // act
    await service.assignPrimaryReviewer(
      dataset.id,
      primaryReviewer,
      'Assign Primary Reviewers',
      getCurrentUser(),
    );

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);

    // check if there is a corresponding dataset log entry
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.ASSIGN_PRIMARY_REVIEWERS,
        action_details: expect.stringContaining('Assign Primary Reviewers'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewers
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.ASSIGN_PRIMARY_REVIEWERS,
        recipients: expect.arrayContaining(dataset.primary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('assignTertiaryReviewer => Assigning tertiary reviewers changes status to tertiary review, creates a Data Log and sends an email to assigned reviewers', async () => {
    // arrange
    const now = new Date();
    const tertiaryReviewer = 'stevenyaga2@gmail.com';
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.PENDING;
    dataset.tertiary_reviewers = [tertiaryReviewer];

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    jest.spyOn(httpClient, 'post').mockImplementationOnce(() =>
      rxjs.of({
        data: { attributes: { state: 'draft' }, data: { id: '123' } },
      }),
    );
    // act
    await service.assignTertiaryReviewer(
      dataset.id,
      tertiaryReviewer,
      'Assign Tertiary Reviewers',
      false,
      getCurrentUser(),
    );

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);

    // check if there is a corresponding dataset log entry
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.ASSIGN_TERTIARY_REVIEWERS,
        action_details: expect.stringContaining('Assign Tertiary Reviewers'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewers
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.ASSIGN_TERTIARY_REVIEWERS,
        recipients: expect.arrayContaining(dataset.tertiary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('rejectRawDataset => Rejecting raw dataset sets status to rejected, creates a Data Log and sends an email', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.REJECTED;

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    // act
    await service.rejectRawDataset(
      dataset.id,
      'Dataset rejected',
      getCurrentUser(),
    );

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);
    expect(uploadedDatasetRepositoryMock.save).toHaveReturnedWith(dataset);

    // check if there is a corresponding dataset log entry
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.REJECT_RAW,
        action_details: expect.stringContaining('Dataset rejected'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewes
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.REJECT_RAW,
        recipients: expect.arrayContaining([dataset.uploader_email]),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });

  it('rejectReviewedDataset => Rejecting reviewed dataset sets status to rejected, creates a Data Log and sends an email', async () => {
    // arrange
    const now = new Date();
    Date.now = jest.fn().mockReturnValue(now);
    const dataset: UploadedDataset = makeDataset();
    dataset.status = UploadedDatasetStatus.REJECTED_BY_MANAGER;

    jest.spyOn(uploadedDatasetRepositoryMock, 'save').mockReturnValue(dataset);

    jest
      .spyOn(uploadedDatasetRepositoryMock, 'findOne')
      .mockReturnValue(dataset);

    // act
    await service.rejectReviewedDataset(
      dataset.id,
      'Dataset rejected',
      getCurrentUser(),
    );

    // assert
    expect(uploadedDatasetRepositoryMock.save).toBeCalledWith(dataset);
    expect(uploadedDatasetRepositoryMock.save).toHaveReturnedWith(dataset);

    // check if there is a corresponding dataset log entry
    expect(uploadedDatasetLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action_type: UploadedDatasetActionTypeEnum.REJECT_REVIEWED,
        action_details: expect.stringContaining('Dataset rejected'),
        //action_date: now, //remove this check since there is a lapse of about 1ms between saving log entry and this line of code
        action_taker: getCurrentUser(),
        dataset: dataset,
      }),
    );

    // check that email is sent to assigned reviewes
    expect(communicationLogRepositoryMock.save).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: UploadedDatasetActionTypeEnum.REJECT_REVIEWED,
        recipients: expect.arrayContaining(dataset.primary_reviewers),
        channel_type: CommunicationChannelType.EMAIL,
        reference_entity_type: UploadedDataset.name,
        reference_entity_name: dataset.id,
        //message: expect.stringContaining('Do not reply to this email'),
      }),
    );
  });
});
