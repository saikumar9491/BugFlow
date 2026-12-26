import { Router } from 'express';
import { getDBStatus } from '../config/db.js';
import { env } from '../config/env.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import projectRoutes from './projectRoutes.js';
import bugRoutes from './bugRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import aiRoutes from './aiRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import logRoutes from './logRoutes.js';
import monitorRoutes from './monitorRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  const db = getDBStatus();
  res.status(200).json({
    success: true,
    service: 'BugFlow AI API',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: db,
    aiConfigured: Boolean(env.AI_API_KEY && env.AI_MODEL),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/projects', projectRoutes);
router.use('/bugs', bugRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ai', aiRoutes);
router.use('/notifications', notificationRoutes);
router.use('/logs', logRoutes);
router.use('/monitors', monitorRoutes);

export default router;
