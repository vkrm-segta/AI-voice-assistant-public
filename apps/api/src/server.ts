import path from 'path';
import dotenv from 'dotenv';
// Try root .env (when running from root or apps/api)
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });


import app from './app.js';
import { logger } from './infrastructure/logging/logger.js';
import { runMigrations } from './infrastructure/database/migrate.js';

const PORT = process.env.PORT || 4000;

runMigrations()
  .then(() => {
    app.listen(PORT, () => {
      logger.info(`🚀 KeyMouse IT Backend API listening on port ${PORT}`);
      logger.info(`AI Tool Endpoint: http://localhost:${PORT}/api/ai/tools/search-company-knowledge`);
    });
  })
  .catch((err) => {
    logger.error('Failed to run migrations on server start:', err);
    // Still start server to allow requests
    app.listen(PORT, () => {
      logger.info(`🚀 KeyMouse IT Backend API listening on port ${PORT}`);
    });
  });

