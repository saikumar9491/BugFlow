import path from 'path';
import multer from 'multer';
import { parseErrorLogText } from '../services/logParserService.js';
import { analyzeBugWithAI, isAIConfigured } from '../services/aiService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ALLOWED_LOG_EXTS = new Set(['.log', '.txt', '.json']);

export const logFileUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB text log limit
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_LOG_EXTS.has(ext)) {
      return cb(new AppError('Only .log, .txt, or .json text log files are allowed.', 400));
    }
    cb(null, true);
  },
});

export const analyzeErrorLogs = asyncHandler(async (req, res) => {
  let rawText = '';

  if (req.file) {
    rawText = req.file.buffer.toString('utf8');
  } else if (typeof req.body?.logText === 'string') {
    rawText = req.body.logText;
  }

  if (!rawText.trim()) {
    throw new AppError('Provide pasted log text or upload a .log/.txt/.json file.', 400);
  }

  const parsed = parseErrorLogText(rawText);

  let aiSuggestion = null;
  let aiStatus = 'not_requested';

  const requestAI =
    req.body?.includeAI === true || req.body?.includeAI === 'true';

  if (requestAI) {
    if (!isAIConfigured()) {
      aiStatus = 'not_configured';
    } else if (parsed.groupedErrors.length === 0) {
      aiStatus = 'no_errors_found';
    } else {
      try {
        const topErr = parsed.groupedErrors[0];
        const aiRes = await analyzeBugWithAI({
          errorMessage: topErr.sample,
          stackTrace: parsed.stackTraces[0] || '',
          description: `Grouped log analysis: ${topErr.count} occurrences out of ${parsed.summary.errorCount} total error entries.`,
        });
        aiSuggestion = aiRes;
        aiStatus = 'completed';
      } catch (err) {
        aiStatus = `failed: ${err.message}`;
      }
    }
  }

  res.status(200).json({
    success: true,
    analysis: parsed,
    aiStatus,
    aiSuggestion,
  });
});
