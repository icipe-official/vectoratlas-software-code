import * as convict from 'convict';

const config = convict({
  publicFolder: {
    type: String,
    doc: 'The location of the public assets',
    default: process.cwd(),
    env: 'PUBLIC_FOLDER',
  },
  configFolder: {
    type: String,
    doc: 'The location of the config files for the API',
    default: process.cwd() + '/public',
    env: 'CONFIG_FOLDER',
  },
  modelOutputBlobFolder: {
    type: String,
    doc: 'The location of model output files that have been uploaded',
    default: process.cwd() + '/../TileServer/data/blobStore/',
    env: 'OVERLAY_BLOB_FOLDER',
  },
  datasetBlobFolder: {
    type: String,
    doc: 'The location where draft datasets have been uploaded',
    default: process.cwd() + '/../TileServer/data/datasetStore/',
    env: 'DATASET_BLOB_FOLDER',
  },
  tileServerDataFolder: {
    type: String,
    doc: 'The location of data for the tile server',
    default: process.cwd() + '/../TileServer/data/',
    env: 'TILESERVER_DATA_FOLDER',
  },
  blobStorageConnectionString: {
    type: String,
    doc: 'The connection string for the blob storage container',
    default: '',
    env: 'AZURE_STORAGE_CONNECTION_STRING',
  },
  blobContainer: {
    type: String,
    doc: 'The name of the blob container',
    default: 'vectoratlas-container',
  },
  dataTemplatesFolder: {
    type: String,
    doc: 'Path to folder storing the data templates',
    default: process.cwd() + '/templates',
    env: 'DATA_TEMPLATES_FOLDER',
  },
  fullOccurrenceDataFolder: {
    type: String,
    doc: 'Path to folder storing the full occurrence data files',
    default: process.cwd() + '/tmp/occurrence_data',
    env: 'FULL_OCCURRENCE_DATA_FOLDER',
  },
  occurrenceGeoJobDir: {
    type: String,
    doc: 'Path to the OccurrenceGeoJob app. The API spawns `node dist/index.js` in this directory (as an awaited CLI child process) to regenerate the full occurrence data files. In the API Docker image the job is not a sibling of the API build context, so set OCC_GEO_JOB_DIR to wherever the job is embedded/mounted.',
    default: process.cwd() + '/../OccurrenceGeoJob',
    env: 'OCC_GEO_JOB_DIR',
  },
  occurrenceGeoJobVersion: {
    type: String,
    doc: 'Version stamp of the OccurrenceGeoJob generation procedure. The job stamps it into generation-ledger.json as generatorVersion and the API compares it with this value, regenerating the full occurrence data when they differ. Also passed to the spawned job as OCC_GEO_JOB_VERSION so the API controls the env the job runs with. Empty/unset disables the version staleness check.',
    default: '',
    env: 'OCC_GEO_JOB_VERSION',
  },
  occurrenceGeoJobBatchSize: {
    type: Number,
    doc: 'Records per DB fetch batch, passed to the spawned OccurrenceGeoJob as OCC_GEO_JOB_BATCH_SIZE so the API controls the env the job runs with. Lower values use less memory but may be slower.',
    default: 1000,
    env: 'OCC_GEO_JOB_BATCH_SIZE',
  },
  databaseGuideFileName: {
    type: String,
    doc: 'Name of data template guide. Must be located inside the `dataTemplatesFolder`',
    default: 'Vector_Atlas_Database_Guide.pdf',
    env: 'DATABASE_GUIDE_FILE_NAME',
  },
  dataExportBatchSize: {
    type: Number,
    doc: 'The max batch size (number of rows) during data export. Tune based on observed deployment environment factors e.g, database/network latency higher give node more room to be idle thus memory pressure is low.',
    default: 200,
    env: 'DATA_EXPORT_BATCH_SIZE',
  },
  dataExportYieldAfter: {
    type: Number,
    doc: 'After how many batches should setImmediate be called. May be useful for giving node time to clean-up memory and process other requests',
    default: 5,
    env: 'DATA_EXPORT_YIELD_AFTER',
  },
  exportUseSasUrls: {
    type: Boolean,
    doc: 'Whether to use expiring SAS URLs for export download links. When false, returns permanent blob URLs (may 403 on private containers). When true, generates read-only SAS tokens.',
    default: true,
    env: 'EXPORT_USE_SAS_URLS',
  },
  exportUseProxyDownload: {
    type: Boolean,
    doc: 'Whether to use the proxy download endpoint (streams file from Azure Blob through the API). Recommended — avoids ACL/SAS issues entirely. When false, falls back to SAS URLs or permanent blob URLs.',
    default: true,
    env: 'EXPORT_USE_PROXY_DOWNLOAD',
  },
  exportSasUrlTtlMinutes: {
    type: Number,
    doc: 'How long the SAS download URL remains valid, in minutes.',
    default: 60,
    env: 'EXPORT_SAS_URL_TTL_MINUTES',
  },
  exportDownloadBaseUrl: {
    type: String,
    doc: 'Base URL for the proxy download endpoint. The download link will be {baseUrl}/exports/download/{jobId}.zip. Set per deployment environment (e.g. http://localhost:3000/vector-api or https://vectoratlas.icipe.org/vector-api).',
    default: '/vector-api',
    env: 'EXPORT_DOWNLOAD_BASE_URL',
  },
});

export default config;
