import { Router } from 'express';
import {
  createMonitor,
  deleteMonitor,
  getMonitorLogs,
  listMonitors,
  runMonitorCheck,
} from '../controllers/monitorController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.use(authenticate);

router.get('/', listMonitors);
router.post('/', requireRole('admin'), createMonitor);
router.post('/:id/check', runMonitorCheck);
router.get('/:id/logs', getMonitorLogs);
router.delete('/:id', requireRole('admin'), deleteMonitor);

export default router;
