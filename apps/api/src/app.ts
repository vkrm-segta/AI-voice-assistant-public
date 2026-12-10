import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import aiRoutes from './modules/ai/ai.routes.js';
import { KnowledgeRepository } from './modules/knowledge/knowledge.repository.js';
import { IngestionService } from './modules/ingestion/ingestion.service.js';
import { errorHandler } from './shared/errors/errorHandler.js';
import { logger } from './infrastructure/logging/logger.js';

const app: express.Express = express();
const knowledgeRepo = new KnowledgeRepository();
const ingestionService = new IngestionService();

app.use(compression());
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const requestId = crypto.randomUUID();
  req.headers['x-request-id'] = requestId;

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`HTTP ${req.method} ${req.originalUrl} - ${res.statusCode} (${duration}ms)`, {
      requestId,
      statusCode: res.statusCode,
      duration
    });
  });

  next();
});

// Root Endpoint
app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'KeyMouse IT AI Agent API',
    status: 'online',
    health: '/health'
  });
});

// Health Checks
app.get('/health', async (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/ready', async (_req, res) => {
  try {
    const stats = await knowledgeRepo.getStats();
    res.status(200).json({ status: 'ready', stats });
  } catch (err: any) {
    res.status(503).json({ status: 'unhealthy', error: err.message });
  }
});

import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB max file size
});

// Knowledge & Admin Endpoints
app.get('/api/knowledge/stats', async (_req, res, next) => {
  try {
    const stats = await knowledgeRepo.getStats();
    res.status(200).json(stats);
  } catch (err) {
    next(err);
  }
});

app.get('/api/knowledge/documents', async (_req, res, next) => {
  try {
    const documents = await knowledgeRepo.getAllActiveDocuments();
    res.status(200).json({ success: true, documents });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/knowledge/documents/:id', async (req, res, next) => {
  try {
    const deleted = await knowledgeRepo.deleteDocument(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }
    res.status(200).json({ success: true, message: 'Document deleted successfully' });
  } catch (err) {
    next(err);
  }
});

app.post('/api/ingestion/upload', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No document file provided.' });
    }

    const result = await ingestionService.ingestUploadedFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

app.post('/api/ingestion/all', async (_req, res, next) => {
  try {
    const report = await ingestionService.ingestAll();
    res.status(200).json({ success: true, report });
  } catch (err) {
    next(err);
  }
});

app.post('/api/ingestion/projects', async (_req, res, next) => {
  try {
    logger.info('API request received to ingest project portfolio data...');
    const report = await ingestionService.ingestProjects();
    res.status(200).json({ success: true, report });
  } catch (err) {
    next(err);
  }
});

import appointmentRoutes from './modules/appointment/appointment.routes.js';

// AI Routes
app.use('/api/v1/ai', aiRoutes);
app.use('/api/ai', aiRoutes);

// Appointment & Booking Routes
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/appointments', appointmentRoutes);


// Global Error Handler
app.use(errorHandler);

export default app;
