import { Router } from 'express';
import { AIController } from './ai.controller.js';

const router: Router = Router();
const controller = new AIController();

// ElevenLabs Server-Side Tool Endpoint
router.post('/tools/search-company-knowledge', controller.searchCompanyKnowledge);

// ElevenLabs Credits Usage Endpoint
router.get('/credits', controller.getElevenLabsCredits);

// Conversation Credit Logging Endpoints
router.post('/conversations/log', controller.logConversationCredits);
router.get('/conversations/logs', controller.getConversationLogs);

export default router;
