import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

import fs from 'fs';
import { fileURLToPath } from 'url';
import { dbPool } from './client.js';
import { logger } from '../logging/logger.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  logger.info('Running database migrations...');
  
  let migrationsDir = path.join(__dirname, 'migrations');
  if (!fs.existsSync(migrationsDir)) {
    const candidates = [
      path.join(__dirname, '..', '..', '..', 'src', 'infrastructure', 'database', 'migrations'),
      path.join(process.cwd(), 'src', 'infrastructure', 'database', 'migrations'),
      path.join(process.cwd(), 'apps', 'api', 'src', 'infrastructure', 'database', 'migrations')
    ];
    const found = candidates.find(dir => fs.existsSync(dir));
    if (found) {
      migrationsDir = found;
    }
  }

  if (!fs.existsSync(migrationsDir)) {
    logger.warn(`Migrations directory not found, skipping migrations.`);
    return;
  }

  const client = await dbPool.connect();
  try {
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

    await client.query('BEGIN');
    for (const file of files) {
      logger.info(`Applying migration: ${file}`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await client.query(sql);
    }
    await client.query('COMMIT');

    logger.info('Database migrations completed successfully!');
  } catch (err: any) {
    await client.query('ROLLBACK');
    logger.error('Migration failed', { error: err.message });
    throw err;
  } finally {
    client.release();
  }
}


if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

