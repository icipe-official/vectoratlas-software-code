import { getTranslation } from '../utils/localization';

export type TimeRange = {
  start: number | null;
  end: number | null;
};

export type MapFilter<T> = {
  value: T;
};

export type VectorAtlasFilters = {
  country: MapFilter<string[] | string>;
  organization: MapFilter<string[]>;
  species: MapFilter<string[]>;
  insecticide: MapFilter<string[]>;
  binary_presence: MapFilter<string[]>;
  abundance_data: MapFilter<string[]>;
  bionomics: MapFilter<boolean[]>;
  isLarval: MapFilter<boolean[]>;
  isAdult: MapFilter<boolean[]>;
  control: MapFilter<boolean[]>;
  season: MapFilter<string[]>;
  timeRange: MapFilter<TimeRange>;
  areaCoordinates: MapFilter<number[][]>;

  [index: string]:
    | MapFilter<string[] | string>
    | MapFilter<boolean[]>
    | MapFilter<string[]>
    | MapFilter<TimeRange>
    | MapFilter<number[][]>;
};

export type SpeciesInformation = {
  id?: string;
  name: string;
  shortDescription: string;
  description: string;
  // On list-page records this will be undefined, since the list query
  // doesn't fetch it — that's expected, not a bug.
  speciesImage: string;
  previewImage: string;
  distributionMapUrl?: string;
  citations: string[];
  link: string;
};

export type FilterSort = {
  page: number;
  rowsPerPage: number;
  orderBy: string;
  order: 'asc' | 'desc';
  startId: number | null;
  endId: number | null;
  textFilter: string;
  filterField: string;
};

export type News = {
  id: string | undefined;
  title: string;
  title_fr?: string;
  title_pt?: string;
  summary: string;
  summary_fr?: string;
  summary_pt?: string;
  article: string;
  article_fr?: string;
  article_pt?: string;
  image: string;
};
export type MapStyles = {
  layers: {
    name: string;
    colorChange: 'fill' | 'stroke';
    fillColor: number[];
    strokeColor: number[];
    strokeWidth: number;
    zIndex: number;
  }[];
  scales: {
    name: string;
    title: string;
    colorMap: number[][];
    unit: string;
    min: number;
    max: number;
  }[];
};

export type MapOverlay = {
  name: string;
  displayName: string;
  sourceLayer: string;
  sourceType: string;
  isVisible: boolean;
  scale?: string;
  colorMapKey?: string;
  blobLocation?: string;
  url?: string;
  params?: string;
  serverType?: string;
  externalLink?: string;
  layerGroup?: string;
};

export type UsersWithRoles = {
  email: string;
  auth0_id: string;
  is_uploader: boolean;
  is_reviewer: boolean;
  is_editor: boolean;
  is_admin: boolean;
  is_reviewer_manager: boolean;
  is_model_manager: boolean;
  disable_notifications: boolean;
};

export type UploadedDataset = {
  id: string | undefined;
  title: string;
  description: string;
  last_uploaded_date: Date;
  country: string;
  region: string;
  is_doi_requested: boolean;
};

export interface DOIMetadata {
  filters: object;
  fields: string[];
}

export type DOI = {
  id: string | undefined;
  creation: Date;
  creator_name: string;
  creator_email: string;
  description: string;
  title: string;
  publication_year: number;
  source_type: string;
  meta_data: DOIMetadata;
  resolving_url: string;
  doi_response: string;
  resolver_id: string;
  doi_id: string;
  is_draft: boolean;
  approval_status: string;
  status_updated_on: Date;
  status_updated_by: string;
  uploaded_dataset: UploadedDataset | undefined;
  comments: string;
  doi_link: string;
};

export type CommunicationLog = {
  id: string | undefined;
  creation: Date;
  subject: string;
  communication_date: Date;
  channel_type: string;
  message_type: string;
  message: string;
  sent_status: string;
  sent_date: Date;
  sent_response: string;
  reference_entity_type: string;
  reference_entity_name: string;
  error_description: string;
  recipients: string;
};

export enum StatusEnum {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  UNDER_REVIEW = 'Under Review',
  REJECTED = 'Rejected',
}

export enum UploadedDatasetStatusEnum {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  UNDER_REVIEW = 'Under Review',
  REJECTED = 'Rejected',
  PRIMARY_REVIEW = 'Primary Review',
  PENDING_ASSIGNING_TERTIARY_REVIEW = 'Pending Tertiary Review',
  TERTIARY_REVIEW = 'Tertiary Review',
  REJECTED_BY_MANAGER = 'Rejected By Reviewer Manager',
  PENDING_APPROVAL = 'Pending Approval',
}

export enum UploadedDatasetActionTypeEnum {
  NEW_UPLOAD = 'New Dataset Upload',
  UPDATE = 'Update Dataset Details',
  REUPLOAD = 'Dataset Re-Upload',
  SEND_EMAIL = 'Send Email',
  APPROVE = 'Approve Dataset',
  REJECT = 'Reject Dataset',
  REVIEW = 'Review Dataset',
  ASSIGN_PRIMARY_REVIEWERS = 'Assign Primary Reviewers',
  ASSIGN_TERTIARY_REVIEWERS = 'Assign Tertiary Reviewers',
  REJECT_RAW = 'Reject Raw Dataset',
  REJECT_REVIEWED = 'Reject Reviewed Data',
  GENERATE_DOI = 'Generate DOI',
  COMPLETE_PRIMARY_REVIEW = 'Complete Primary Review',
  COMPLETE_TERTIARY_REVIEW = 'Complete Tertiary Review',
  VALIDATE = 'Validate Dataset',
  ADHOC_VALIDATE = 'Adhoc Dataset Validation',
  REQUEST_REUPLOAD = 'Request Dataset Re-upload',
  VIEW_MAP = 'View Data On Map',
  VIEW_DETAILS = 'Open',
  NONE = 'None',
  REASSIGN_TERTIARY_REVIEWERS = 'Reassign Tertiary Reviewer',
}

export type DatasetFileType = 'Raw' | 'Primary Approved' | 'Tertiary Approved';
export type ModelFileType = 'Raw' | 'Approved';

export enum RolesEnum {
  UPLOADER = 'uploader',
  ADMIN = 'admin',
  REVIEWER = 'reviewer',
  REVIEWER_MANAGER = 'reviewer-manager',
  EDITOR = 'editor',
  MODEL_MANAGER = 'model-manager',
}

export enum WMTSWorkspacesEnum {
  SPECIES = 'species_maps',
  IR = 'ir_maps',
}

export type UploadedModel = {
  id: string | undefined;
  title: string;
  description: string;
  last_uploaded_date: Date;
  country: string;
  region: string;
  is_doi_requested: boolean;
};

export enum UploadedModelStatusEnum {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  UNDER_REVIEW = 'Under Review',
  REJECTED = 'Rejected',
  PRIMARY_REVIEW = 'Primary Review',
  PENDING_ASSIGNING_TERTIARY_REVIEW = 'Pending Tertiary Review',
  TERTIARY_REVIEW = 'Tertiary Review',
  REJECTED_BY_MANAGER = 'Rejected By Reviewer Manager',
  PENDING_APPROVAL = 'Pending Approval',
}

export enum UploadedModelActionTypeEnum {
  NEW_UPLOAD = 'New Model Upload',
  UPDATE = 'Update Model Details',
  REUPLOAD = 'Model Re-Upload',
  SEND_EMAIL = 'Send Email',
  APPROVE = 'Approve Model',
  REJECT = 'Reject Model',
  REVIEW = 'Review Model',
  ASSIGN_PRIMARY_REVIEWERS = 'Assign Primary Reviewers',
  ASSIGN_TERTIARY_REVIEWERS = 'Assign Tertiary Reviewers',
  REJECT_RAW = 'Reject Raw Model',
  REJECT_REVIEWED = 'Reject Reviewed Data',
  GENERATE_DOI = 'Generate DOI',
  COMPLETE_PRIMARY_REVIEW = 'Complete Primary Review',
  COMPLETE_TERTIARY_REVIEW = 'Complete Tertiary Review',
  VALIDATE = 'Validate Model',
  ADHOC_VALIDATE = 'Adhoc Model Validation',
  REQUEST_REUPLOAD = 'Request Model Re-upload',
  VIEW_MAP = 'View Data On Map',
  VIEW_DETAILS = 'Open',
  NONE = 'None',
  REASSIGN_TERTIARY_REVIEWERS = 'Reassign Tertiary Reviewer',
  DELETE = 'Delete',
}

export type Dataset = {
  id: string;
  status?: string;
  doi?: string;
  UpdatedBy?: string;
  UpdatedAt?: Date;
  ReviewedBy?: string[];
  ReviewedAt?: Date[];
  ApprovedBy?: string[];
  ApprovedAt?: Date[];
  dataType?: string;
  dataSource?: string;
  description?: string;
  title?: string;
  location?: string;
  region?: string;
  fileName: string;
  fileSize: number;
  fileType: string;
};
