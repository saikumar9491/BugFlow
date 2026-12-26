import { Router } from 'express';
import {
  analyzeBug,
  getAIStatus,
  getAnalysesForBug,
  getHistory,
} from '../controllers/aiController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { analyzeBugSchema } from '../validators/aiSchemas.js';

const router = Router();

router.use(authenticate);

router.get('/status', getAIStatus);
router.post('/analyze', validate(analyzeBugSchema), analyzeBug);
router.get('/history', getHistory);
router.get('/bugs/:bugId', getAnalysesForBug);

export default router;
