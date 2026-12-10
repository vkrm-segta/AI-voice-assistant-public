import dotenv from 'dotenv';
dotenv.config();

import { IngestionService } from '../apps/api/src/modules/ingestion/ingestion.service.js';
import { runMigrations } from '../apps/api/src/infrastructure/database/migrate.js';
import { logger } from '../apps/api/src/infrastructure/logging/logger.js';

async function main() {
  await runMigrations();
  const service = new IngestionService();
  logger.info('Running website ingestion...');
  const report = await service.ingestWebsite();
  console.log('\n=== WEBSITE INGESTION REPORT ===');
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}

main().catch(err => {
  console.error('Website ingestion failed:', err);
  process.exit(1);
});
