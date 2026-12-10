import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { IngestionService } from '../apps/api/src/modules/ingestion/ingestion.service.js';
import { runMigrations } from '../apps/api/src/infrastructure/database/migrate.js';
import { logger } from '../apps/api/src/infrastructure/logging/logger.js';

async function main() {
  await runMigrations();
  const service = new IngestionService();
  logger.info('Running complete one-time ingestion pipeline (Website + Project API)...');
  const reports = await service.ingestAll();
  
  console.log('\n==================================================');
  console.log('           KEYMOUSE IT INGESTION REPORT           ');
  console.log('==================================================');
  reports.forEach(r => {
    console.log(`Source: ${r.sourceType}`);
    console.log(`Version: ${r.versionNumber}`);
    console.log(`Documents Created: ${r.documentsCreated}`);
    console.log(`Chunks Created: ${r.chunksCreated}`);
    console.log(`Embeddings Generated: ${r.embeddingsGenerated}`);
    console.log(`Duration: ${r.durationMs}ms`);
    console.log(`Status: ${r.status}`);
    console.log('--------------------------------------------------');
  });

  process.exit(0);
}

main().catch(err => {
  console.error('All ingestion failed:', err);
  process.exit(1);
});
