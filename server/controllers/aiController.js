import AIAnalysis from '../models/AIAnalysis.js';
import Bug from '../models/Bug.js';
import {
  getAccessibleProjectIds,
  isProjectMember,
  isValidObjectId,
} from '../middleware/projectAccess.js';
import {
  analyzeBugWithAI,
  getAIStatusInfo,
} from '../services/aiService.js';
import { logActivity } from '../services/activityService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAIStatus = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    ...getAIStatusInfo(),
  });
});

export const analyzeBug = asyncHandler(async (req, res) => {
  const {
    bugId = null,
    errorMessage = '',
    stackTrace = '',
    description = '',
    codeSnippet = '',
    language = '',
    framework = '',
  } = req.body;

  let linkedBug = null;
  if (bugId) {
    if (!isValidObjectId(bugId)) {
      throw new AppError('Invalid bug ID.', 400);
    }
    linkedBug = await Bug.findById(bugId).populate(
      'project',
      'owner members name'
    );
    if (!linkedBug) {
      throw new AppError('Linked bug not found.', 404);
    }
    if (!isProjectMember(req.user, linkedBug.project)) {
      throw new AppError('You do not have access to this bug.', 403);
    }
  }

  const input = {
    errorMessage,
    stackTrace,
    description,
    codeSnippet,
    language,
    framework,
  };

  const { result, provider, model } = await analyzeBugWithAI(input);

  const record = await AIAnalysis.create({
    bug: linkedBug ? linkedBug._id : null,
    project: linkedBug ? linkedBug.project._id : null,
    user: req.user._id,
    input,
    result,
    provider,
    model,
    status: 'completed',
  });

  if (linkedBug) {
    linkedBug.aiRecommendedPriority = result.suggestedPriority;
    linkedBug.aiPriorityReason =
      result.rootCauses?.[0] || result.errorExplanation.slice(0, 240);
    await linkedBug.save();

    await logActivity({
      bug: linkedBug._id,
      project: linkedBug.project._id,
      user: req.user._id,
      action: 'ai_analyzed',
      newValue: `${result.suggestedPriority} priority / ${result.suggestedSeverity} severity`,
    });
  }

  res.status(200).json({
    success: true,
    analysis: record,
    disclaimer:
      'AI-generated solutions are suggestions only and require developer verification before deployment.',
  });
});

export const getHistory = asyncHandler(async (req, res) => {
  const accessibleIds = await getAccessibleProjectIds(req.user);

  const filter =
    req.user.role === 'admin'
      ? {}
      : {
          $or: [
            { user: req.user._id },
            { project: { $in: accessibleIds } },
          ],
        };

  const analyses = await AIAnalysis.find(filter)
    .populate('bug', 'bugId title status')
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .limit(30);

  res.status(200).json({
    success: true,
    analyses,
  });
});

export const getAnalysesForBug = asyncHandler(async (req, res) => {
  const { bugId } = req.params;
  if (!isValidObjectId(bugId)) {
    throw new AppError('Invalid bug ID.', 400);
  }
  const bug = await Bug.findById(bugId).populate('project', 'owner members');
  if (!bug) {
    throw new AppError('Bug not found.', 404);
  }
  if (!isProjectMember(req.user, bug.project)) {
    throw new AppError('You do not have access to this bug.', 403);
  }

  const analyses = await AIAnalysis.find({ bug: bug._id })
    .populate('user', 'name email role')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    analyses,
  });
});
