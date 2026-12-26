import { Router } from 'express';
import { analyzeErrorLogs, logFileUpload } from '../controllers/logController.js';
import { authenticate } from '../middleware/auth.js';
import { handleMulterUpload } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);

router.post(
  '/analyze',
  handleMulterUpload(logFileUpload.single('logFile')),
  analyzeErrorLogs
);

export default router;
