import { Router } from 'express';
import {
  listProjectCandidates,
  listUsers,
  updateUserRole,
  updateUserStatus,
} from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  updateUserRoleSchema,
  updateUserStatusSchema,
} from '../validators/authSchemas.js';

const router = Router();

router.use(authenticate, requireRole('admin'));

router.get('/', listUsers);
router.get('/project-candidates', listProjectCandidates);
router.patch('/:id/role', validate(updateUserRoleSchema), updateUserRole);
router.patch('/:id/status', validate(updateUserStatusSchema), updateUserStatus);

export default router;
