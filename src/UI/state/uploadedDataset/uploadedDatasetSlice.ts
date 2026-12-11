import { createSlice, PayloadAction, StoreEnhancer } from '@reduxjs/toolkit';
import { NumericDictionary } from 'lodash';

export interface DOIState {
  id: string;
  doi_id: string;
  doi_link: string;
}

export interface UploadedDatasetLogState {
  action_type: string;
  action_date: Date;
  action_details: string;
  action_taker: string;
}

export interface UploadedDataset {
  id: string;
  owner: string;
  creation: string;
  updater: string;
  modified: string;
  title: string;
  author: string;
  description: string;
  affiliated_institution: string;
  uploaded_file_name: string;
  uploaded_file_name_primary_reviewed: string;
  uploaded_file_name_tertiary_reviewed: string;
  converted_file_name: string;
  provided_doi: string;
  status: string;
  last_status_update_date: string;
  uploader_email: string;
  uploader_name: string;
  primary_reviewers: string[];
  tertiary_reviewers: string[];
  is_reupload_requested: boolean;
  is_reuploaded: boolean;
  uploaded_dataset_log: UploadedDatasetLogState[];
  is_doi_requested: boolean;
  doi: DOIState | null;
  organization: { id: string; name: string; logo?: string | null } | null;
  dataset_type: string;
  is_tertiary_review_reassigned: boolean;
  reassigned_tertiary_reviewers: string[];
  is_validated: boolean;
  validation_start_row: number;
  validation_end_row: number;
  total_rows: number;
  invalid_rows: number[];
  validation_errors: string;
  ingestion_status: string;
  ingestion_errors: string;
  total_ingested_rows: number;
  ingestion_progress: number;
}

export interface UploadedDatasetState {
  currentUploadedDataset: UploadedDataset;
  loading: boolean;
  downloading: boolean;
  uploadedDatasets: UploadedDataset[];
  isProcessingAction: boolean;
  //validationErrors: { [s: string]: string };
  validationErrors: { [s: string]: [] };
  isDatasetValid: boolean | undefined;
  startRow: number | undefined;
  endRow: number | undefined;
  totalRows: number;
  aggregateValidationErrors: boolean;
  ingestionStatus: string | undefined;
  ingestionProgress: number;
  ingestionErrors: string;
}

export const initialState: () => UploadedDatasetState = () => ({
  currentUploadedDataset: {
    id: '',
    owner: '',
    creation: '',
    updater: '',
    modified: '',
    title: '',
    author: '',
    description: '',
    affiliated_institution: '',
    uploaded_file_name: '',
    uploaded_file_name_primary_reviewed: '',
    uploaded_file_name_tertiary_reviewed: '',
    converted_file_name: '',
    provided_doi: '',
    status: '',
    last_status_update_date: '',
    uploader_email: '',
    uploader_name: '',
    primary_reviewers: [],
    tertiary_reviewers: [],
    is_reupload_requested: false,
    is_reuploaded: false,
    uploaded_dataset_log: [],
    is_doi_requested: false,
    doi: null,
    organization: null,
    dataset_type: '',
    is_tertiary_review_reassigned: false,
    reassigned_tertiary_reviewers: [],
    is_validated: false,
    validation_start_row: 0,
    validation_end_row: 0,
    total_rows: 0,
    invalid_rows: [],
    validation_errors: '{}',
    ingestion_status: '',
    ingestion_errors: '',
    total_ingested_rows: 0,
    ingestion_progress: 0,
  },
  loading: false,
  downloading: false,
  uploadedDatasets: [],
  isProcessingAction: false,
  validationErrors: {},
  isDatasetValid: undefined,
  startRow: 0,
  endRow: 0,
  totalRows: 0,
  aggregateValidationErrors: false,
  ingestionStatus: '',
  ingestionProgress: 0,
  ingestionErrors: '',
});

export const uploadedDatasetSlice = createSlice({
  name: 'uploadedDataset',
  initialState: initialState(),
  reducers: {
    setCurrentUploadedDataset(state, action) {
      state.currentUploadedDataset = action.payload;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setDownloading(state, action: PayloadAction<boolean>) {
      state.downloading = action.payload;
    },
    setUploadedDatasets(state, action) {
      state.uploadedDatasets = action.payload;
    },
    setIsProcessingAction(state, action: PayloadAction<boolean>) {
      state.isProcessingAction = action.payload;
    },
    setValidationErrors(state, action: PayloadAction<any>) {
      // if (typeof action.payload === 'string') {
      //   state.validationErrors = [{ error: [action.payload] }];
      // } else {
      //   state.validationErrors = action.payload;
      // }
      state.validationErrors = action.payload;
    },
    setIsDatasetValid(state, action: PayloadAction<boolean | undefined>) {
      state.isDatasetValid = action.payload;
    },
    // setUploadedDatasetLogs(state, action) {
    //   state.currentUploadedDataset.logs = action.payload;
    // },

    setStartRow(state, action: PayloadAction<number>) {
      state.startRow = action.payload;
    },
    setEndRow(state, action: PayloadAction<number>) {
      state.endRow = action.payload;
    },
    setAggregateValidationErrors(state, action: PayloadAction<boolean>) {
      state.aggregateValidationErrors = action.payload;
    },
    setTotalRows(state, action: PayloadAction<number>) {
      state.totalRows = action.payload;
    },
    setIngestionStatus(state, action: PayloadAction<string | undefined>) {
      state.ingestionStatus = action.payload;
    },
    setIngestionProgress(state, action: PayloadAction<number>) {
      state.ingestionProgress = action.payload;
    },
    setIngestionErrors(state, action: PayloadAction<any>) {
      state.ingestionErrors = action.payload;
    },
  },
});

export const {
  setCurrentUploadedDataset,
  setLoading,
  setIsProcessingAction,
  setDownloading,
  setUploadedDatasets,
  setValidationErrors,
  setIsDatasetValid,
  // setUploadedDatasetLogs,
  setStartRow,
  setEndRow,
  setTotalRows,
  setAggregateValidationErrors,
  setIngestionStatus,
  setIngestionProgress,
  setIngestionErrors,
} = uploadedDatasetSlice.actions;

export default uploadedDatasetSlice.reducer;
