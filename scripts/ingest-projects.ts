import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

import { IngestionService } from '../apps/api/src/modules/ingestion/ingestion.service.js';
import { runMigrations } from '../apps/api/src/infrastructure/database/migrate.js';
import { logger } from '../apps/api/src/infrastructure/logging/logger.js';

async function main() {
  await runMigrations();
  const service = new IngestionService();
  logger.info('Running project API ingestion from portfolio source...');
  const report = await service.ingestProjects();
  
  console.log('\n==================================================');
  console.log('       KEYMOUSE IT PROJECT INGESTION REPORT       ');
  console.log('==================================================');
  console.log(`Source Type:           ${report.sourceType}`);
  console.log(`Version Number:        ${report.versionNumber}`);
  console.log(`Documents Created:     ${report.documentsCreated}`);
  console.log(`Chunks Created:        ${report.chunksCreated}`);
  console.log(`Embeddings Generated:  ${report.embeddingsGenerated}`);
  console.log(`Duration:              ${report.durationMs}ms`);
  console.log(`Status:                ${report.status}`);
  console.log('==================================================\n');

  process.exit(0);
}

main().catch(err => {
  console.error('Project API ingestion failed:', err);
  process.exit(1);
});
