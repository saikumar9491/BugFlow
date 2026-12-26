import { Router } from 'express';
import {
  assignBug,
  checkDuplicateBugs,
  createBug,
  deleteBug,
  deleteBugAttachment,
  getBug,
  getBugActivity,
  listBugs,
  listMyAssignedBugs,
  listMyReportedBugs,
  recommendBugPriority,
  serveBugAttachment,
  transitionBugStatus,
  updateBug,
  uploadBugAttachment,
} from '../controllers/bugController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';
import { handleMulterUpload, screenshotUpload } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  assignBugSchema,
  createBugSchema,
  transitionStatusSchema,
  updateBugSchema,
} from '../validators/bugSchemas.js';
import {
  createComment,
  deleteComment,
  listComments,
  updateComment,
} from '../controllers/commentController.js';
import {
  createCommentSchema,
  updateCommentSchema,
} from '../validators/commentSchemas.js';
import {
  checkDuplicatesSchema,
  recommendPrioritySchema,
} from '../validators/aiSchemas.js';

const router = Router();

router.use(authenticate);

router.get('/', listBugs);
router.get('/my-assigned', requireRole('admin', 'developer'), listMyAssignedBugs);
router.get('/my-reported', requireRole('admin', 'tester'), listMyReportedBugs);
router.post('/check-duplicates', validate(checkDuplicatesSchema), checkDuplicateBugs);
router.post('/recommend-priority', validate(recommendPrioritySchema), recommendBugPriority);
router.post('/', requireRole('admin', 'tester'), validate(createBugSchema), createBug);

router.get('/:id', getBug);
router.patch('/:id', validate(updateBugSchema), updateBug);
router.delete('/:id', requireRole('admin'), deleteBug);

router.patch('/:id/assign', requireRole('admin'), validate(assignBugSchema), assignBug);
router.patch('/:id/status', validate(transitionStatusSchema), transitionBugStatus);
router.get('/:id/activity', getBugActivity);

router.get('/:id/comments', listComments);
router.post('/:id/comments', validate(createCommentSchema), createComment);
router.patch('/:id/comments/:commentId', validate(updateCommentSchema), updateComment);
router.delete('/:id/comments/:commentId', deleteComment);

router.post(
  '/:id/attachments',
  handleMulterUpload(screenshotUpload.single('screenshot')),
  uploadBugAttachment
);
router.get('/:id/attachments/:filename', serveBugAttachment);
router.delete('/:id/attachments/:filename', deleteBugAttachment);

export default router;
