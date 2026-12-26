import { Router } from 'express';
import {
  addProjectMember,
  createProject,
  deleteProject,
  getProject,
  listProjects,
  removeProjectMember,
  updateProject,
} from '../controllers/projectController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  addMemberSchema,
  createProjectSchema,
  updateProjectSchema,
} from '../validators/projectSchemas.js';

const router = Router();

router.use(authenticate);

router.get('/', listProjects);
router.post('/', requireRole('admin'), validate(createProjectSchema), createProject);
router.get('/:id', getProject);
router.patch('/:id', requireRole('admin'), validate(updateProjectSchema), updateProject);
router.delete('/:id', requireRole('admin'), deleteProject);

router.post(
  '/:id/members',
  requireRole('admin'),
  validate(addMemberSchema),
  addProjectMember
);
router.delete('/:id/members/:userId', requireRole('admin'), removeProjectMember);

export default router;
