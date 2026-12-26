import Bug from '../models/Bug.js';
import Project from '../models/Project.js';
import { getAccessibleProjectIds } from '../middleware/projectAccess.js';

export const METRIC_FORMULAS = {
  totalProjects: 'Count of projects accessible to the current user.',
  totalBugs: 'Count of all bugs belonging to accessible projects.',
  openBugs: 'Bugs with status "Open" or "Reopened".',
  assignedBugs: 'Bugs with status "Assigned".',
  inProgressBugs: 'Bugs with status "In Progress".',
  resolvedBugs: 'Bugs with status "Resolved" or "Closed".',
  criticalBugs: 'Bugs with priority "Critical".',
  overdueBugs:
    'Bugs where dueDate < current time and status is not in [Resolved, Closed, Duplicate, Rejected].',
  resolutionRate:
    'totalBugs > 0 ? round((resolvedBugs / totalBugs) * 100, 1) : 0',
  avgResolutionTimeHours:
    'Mean of (resolvedAt - createdAt) in hours across bugs that have a resolvedAt timestamp.',
};

async function buildBugScope(user, projectId) {
  const accessibleIds = await getAccessibleProjectIds(user);
  if (projectId) {
    const allowed =
      user.role === 'admin' ||
      accessibleIds.some((id) => id.toString() === projectId.toString());
    if (!allowed) return null;
    return { projectIds: [projectId], match: { project: projectId } };
  }

  if (user.role === 'admin') {
    return { projectIds: accessibleIds, match: {} };
  }

  return {
    projectIds: accessibleIds,
    match: { project: { $in: accessibleIds } },
  };
}

export async function computeOverviewMetrics(user, projectId = null) {
  const scope = await buildBugScope(user, projectId);
  if (!scope) return null;

  const projectCountQuery = projectId
    ? Project.countDocuments({ _id: projectId })
    : user.role === 'admin'
    ? Project.countDocuments({})
    : Project.countDocuments({ _id: { $in: scope.projectIds } });

  const now = new Date();
  const [totalProjects, bugAgg] = await Promise.all([
    projectCountQuery,
    Bug.aggregate([
      { $match: scope.match },
      {
        $facet: {
          counts: [
            {
              $group: {
                _id: null,
                totalBugs: { $sum: 1 },
                openBugs: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['Open', 'Reopened']] }, 1, 0],
                  },
                },
                assignedBugs: {
                  $sum: { $cond: [{ $eq: ['$status', 'Assigned'] }, 1, 0] },
                },
                inProgressBugs: {
                  $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
                },
                underTestingBugs: {
                  $sum: { $cond: [{ $eq: ['$status', 'Under Testing'] }, 1, 0] },
                },
                resolvedBugs: {
                  $sum: {
                    $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
                  },
                },
                criticalBugs: {
                  $sum: { $cond: [{ $eq: ['$priority', 'Critical'] }, 1, 0] },
                },
                overdueBugs: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$dueDate', null] },
                          { $lt: ['$dueDate', now] },
                          {
                            $not: {
                              $in: [
                                '$status',
                                ['Resolved', 'Closed', 'Duplicate', 'Rejected'],
                              ],
                            },
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          resolutionTime: [
            {
              $match: {
                resolvedAt: { $ne: null },
              },
            },
            {
              $project: {
                diffMs: { $subtract: ['$resolvedAt', '$createdAt'] },
              },
            },
            {
              $group: {
                _id: null,
                avgMs: { $avg: '$diffMs' },
                sampleCount: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
  ]);

  const rawCounts = bugAgg[0]?.counts[0] || {
    totalBugs: 0,
    openBugs: 0,
    assignedBugs: 0,
    inProgressBugs: 0,
    underTestingBugs: 0,
    resolvedBugs: 0,
    criticalBugs: 0,
    overdueBugs: 0,
  };

  const resTime = bugAgg[0]?.resolutionTime[0];
  const avgResolutionTimeHours = resTime
    ? Math.round((resTime.avgMs / (1000 * 60 * 60)) * 10) / 10
    : 0;

  const resolutionRate =
    rawCounts.totalBugs > 0
      ? Math.round((rawCounts.resolvedBugs / rawCounts.totalBugs) * 1000) / 10
      : 0;

  return {
    totalProjects,
    totalBugs: rawCounts.totalBugs,
    openBugs: rawCounts.openBugs,
    assignedBugs: rawCounts.assignedBugs,
    inProgressBugs: rawCounts.inProgressBugs,
    underTestingBugs: rawCounts.underTestingBugs,
    resolvedBugs: rawCounts.resolvedBugs,
    criticalBugs: rawCounts.criticalBugs,
    overdueBugs: rawCounts.overdueBugs,
    resolutionRate,
    avgResolutionTimeHours,
    avgResolutionSampleCount: resTime?.sampleCount || 0,
    formulas: METRIC_FORMULAS,
  };
}

export async function computeChartDatasets(user, projectId = null) {
  const scope = await buildBugScope(user, projectId);
  if (!scope) return null;

  const eightWeeksAgo = new Date();
  eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    statusDist,
    priorityDist,
    categoryDist,
    weeklyReported,
    weeklyResolved,
    monthlyReported,
    monthlyResolved,
    projectStats,
    developerWorkload,
  ] = await Promise.all([
    Bug.aggregate([
      { $match: scope.match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, name: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Bug.aggregate([
      { $match: scope.match },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $project: { _id: 0, name: '$_id', count: 1 } },
    ]),
    Bug.aggregate([
      { $match: scope.match },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $project: { _id: 0, name: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]),
    Bug.aggregate([
      { $match: { ...scope.match, createdAt: { $gte: eightWeeksAgo } } },
      {
        $group: {
          _id: {
            year: { $isoWeekYear: '$createdAt' },
            week: { $isoWeek: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } },
    ]),
    Bug.aggregate([
      {
        $match: {
          ...scope.match,
          resolvedAt: { $ne: null, $gte: eightWeeksAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $isoWeekYear: '$resolvedAt' },
            week: { $isoWeek: '$resolvedAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } },
    ]),
    Bug.aggregate([
      { $match: { ...scope.match, createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Bug.aggregate([
      {
        $match: {
          ...scope.match,
          resolvedAt: { $ne: null, $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$resolvedAt' },
            month: { $month: '$resolvedAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Bug.aggregate([
      { $match: scope.match },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
          open: {
            $sum: {
              $cond: [
                {
                  $not: {
                    $in: ['$status', ['Resolved', 'Closed', 'Duplicate', 'Rejected']],
                  },
                },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'projects',
          localField: '_id',
          foreignField: '_id',
          as: 'projectDoc',
        },
      },
      { $unwind: { path: '$projectDoc', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          projectId: '$_id',
          name: { $ifNull: ['$projectDoc.name', 'Unknown'] },
          total: 1,
          resolved: 1,
          open: 1,
        },
      },
      { $sort: { total: -1 } },
    ]),
    Bug.aggregate([
      { $match: { ...scope.match, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          active: {
            $sum: {
              $cond: [
                {
                  $not: {
                    $in: ['$status', ['Resolved', 'Closed', 'Duplicate', 'Rejected']],
                  },
                },
                1,
                0,
              ],
            },
          },
          completed: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
          total: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userDoc',
        },
      },
      { $unwind: { path: '$userDoc', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          name: { $ifNull: ['$userDoc.name', 'Unknown'] },
          active: 1,
          completed: 1,
          total: 1,
        },
      },
      { $sort: { active: -1, total: -1 } },
    ]),
  ]);

  // Merge weekly buckets
  const weeklyMap = new Map();
  for (const row of weeklyReported) {
    const key = `${row._id.year}-W${String(row._id.week).padStart(2, '0')}`;
    weeklyMap.set(key, { week: key, reported: row.count, resolved: 0 });
  }
  for (const row of weeklyResolved) {
    const key = `${row._id.year}-W${String(row._id.week).padStart(2, '0')}`;
    const existing = weeklyMap.get(key) || { week: key, reported: 0, resolved: 0 };
    existing.resolved = row.count;
    weeklyMap.set(key, existing);
  }
  const weeklyReportedVsResolved = [...weeklyMap.values()].sort((a, b) =>
    a.week.localeCompare(b.week)
  );

  // Merge monthly buckets (always emit 6 months chronologically)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = new Map();
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyMap.set(key, {
      month: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
      reported: 0,
      resolved: 0,
    });
  }
  for (const row of monthlyReported) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    if (monthlyMap.has(key)) monthlyMap.get(key).reported = row.count;
  }
  for (const row of monthlyResolved) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    if (monthlyMap.has(key)) monthlyMap.get(key).resolved = row.count;
  }
  const monthlyTrends = [...monthlyMap.values()];

  return {
    statusDistribution: statusDist,
    priorityDistribution: priorityDist,
    categoryDistribution: categoryDist,
    weeklyReportedVsResolved,
    monthlyTrends,
    projectStats,
    developerWorkload,
  };
}
