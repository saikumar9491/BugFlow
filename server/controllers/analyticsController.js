import mongoose from 'mongoose';
import {
  computeChartDatasets,
  computeOverviewMetrics,
} from '../services/analyticsService.js';
import { isValidObjectId } from '../middleware/projectAccess.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function parseProjectFilter(raw) {
  if (!raw) return null;
  if (!isValidObjectId(raw)) {
    throw new AppError('Invalid project filter ID.', 400);
  }
  return new mongoose.Types.ObjectId(raw);
}

export const getOverview = asyncHandler(async (req, res) => {
  const projectId = parseProjectFilter(req.query.project);
  const overview = await computeOverviewMetrics(req.user, projectId);
  if (!overview) {
    throw new AppError('You do not have access to this project analytics.', 403);
  }

  res.status(200).json({
    success: true,
    overview,
  });
});

export const getCharts = asyncHandler(async (req, res) => {
  const projectId = parseProjectFilter(req.query.project);
  const charts = await computeChartDatasets(req.user, projectId);
  if (!charts) {
    throw new AppError('You do not have access to this project analytics.', 403);
  }

  res.status(200).json({
    success: true,
    charts,
  });
});
