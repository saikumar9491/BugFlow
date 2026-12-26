import { Router } from 'express';
import { getCharts, getOverview } from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/overview', getOverview);
router.get('/charts', getCharts);

export default router;
