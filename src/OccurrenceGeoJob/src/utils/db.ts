import { Pool } from 'pg';
import logger from './logger.js';

// SSL is enabled when PGSSL=true, or when the API pod's DB_ENCRYPT_CONNECTION
// is true — the job is spawned inside the API image and should follow the same
// encryption setting as the API's own connection (prod pg_hba requires SSL).
const enableSsl =
  process.env.PGSSL?.toLowerCase() === 'true' ||
  process.env.DB_ENCRYPT_CONNECTION?.toLowerCase() === 'true' ||
  false;

const pool = new Pool(
  enableSsl
    ? {
        ssl: { rejectUnauthorized: false },
      }
    : undefined,
);

pool.on('error', (err) => {
  logger.error('unexpected pool error %O', err);
});

async function gracefullShutdown(exitCode: number = 0) {
  await pool.end();
  process.exit(exitCode);
}

process.on('SIGINT', async () => {
  await gracefullShutdown();
});

process.on('SIGTERM', async () => {
  await gracefullShutdown();
});

process.on('uncaughtException', async (err) => {
  logger.error('Uncaught Exception: %O', err);
  await pool.end(); // Clean up before crashing
  process.exit(1);
});

process.on('unhandledRejection', async (err) => {
  logger.error('Unhandled Rejection: %O', err);
  await gracefullShutdown(1);
});

export default pool;
