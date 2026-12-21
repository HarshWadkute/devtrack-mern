import mongoose from 'mongoose';
import Issue from '../models/Issue.js';
import {
  AppError,
  escapeRegex,
  isSafeHttpUrl,
  pickAllowedFields,
  requireNonEmptyString
} from '../utils/validators.js';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  assertValidTransition
} from '../utils/workflow.js';

const CREATABLE_FIELDS = [
  'title',
  'description',
  'category',
  'priority',
  'reporterName',
  'assignedTo',
  'stepsToReproduce',
  'expectedBehaviour',
  'actualBehaviour'
];

const UPDATABLE_FIELDS = [
  'title',
  'description',
  'category',
  'priority',
  'assignedTo',
  'stepsToReproduce',
  'expectedBehaviour',
  'actualBehaviour'
];

function validateIssueId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid issue ID format.', 400);
  }
}

export function getHealth(req, res) {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: 'ok',
    database: isDbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
}

export async function getIssues(req, res, next) {
  try {
    const { search, status, priority, category, sort = 'newest' } = req.query;
    const filter = {};

    if (status) {
      if (!ISSUE_STATUSES.includes(status)) {
        throw new AppError(`Invalid status filter. Allowed: ${ISSUE_STATUSES.join(', ')}.`, 400);
      }
      filter.status = status;
    }

    if (priority) {
      if (!ISSUE_PRIORITIES.includes(priority)) {
        throw new AppError(
          `Invalid priority filter. Allowed: ${ISSUE_PRIORITIES.join(', ')}.`,
          400
        );
      }
      filter.priority = priority;
    }

    if (category) {
      if (!ISSUE_CATEGORIES.includes(category)) {
        throw new AppError(
          `Invalid category filter. Allowed: ${ISSUE_CATEGORIES.join(', ')}.`,
          400
        );
      }
      filter.category = category;
    }

    if (search && String(search).trim() !== '') {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { reporterName: regex },
        { assignedTo: regex }
      ];
    }

    const sortOrder = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const issues = await Issue.find(filter).sort(sortOrder);

    res.status(200).json({
      issues,
      total: issues.length
    });
  } catch (err) {
    next(err);
  }
}

export async function getIssueStats(req, res, next) {
  try {
    const [statusCounts, categoryCounts, criticalIssues, recentIssues] = await Promise.all([
      Issue.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Issue.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Issue.countDocuments({ priority: 'Critical' }),
      Issue.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title category priority status reporterName assignedTo createdAt updatedAt')
    ]);

    const statusMap = Object.fromEntries(ISSUE_STATUSES.map((s) => [s, 0]));
    let totalIssues = 0;
    for (const item of statusCounts) {
      if (item._id in statusMap) {
        statusMap[item._id] = item.count;
      }
      totalIssues += item.count;
    }

    const categoryDistribution = Object.fromEntries(ISSUE_CATEGORIES.map((c) => [c, 0]));
    for (const item of categoryCounts) {
      if (item._id in categoryDistribution) {
        categoryDistribution[item._id] = item.count;
      }
    }

    res.status(200).json({
      totalIssues,
      openIssues: statusMap.Open,
      inProgressIssues: statusMap['In Progress'],
      resolvedIssues: statusMap.Resolved,
      closedIssues: statusMap.Closed,
      reopenedIssues: statusMap.Reopened,
      criticalIssues,
      categoryDistribution,
      recentIssues
    });
  } catch (err) {
    next(err);
  }
}

export async function getKnowledgeBase(req, res, next) {
  try {
    const { search, category } = req.query;
    const filter = {
      status: 'Closed',
      'resolutions.0': { $exists: true }
    };

    if (category) {
      if (!ISSUE_CATEGORIES.includes(category)) {
        throw new AppError(
          `Invalid category filter. Allowed: ${ISSUE_CATEGORIES.join(', ')}.`,
          400
        );
      }
      filter.category = category;
    }

    if (search && String(search).trim() !== '') {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { 'resolutions.rootCause': regex },
        { 'resolutions.solutionExplanation': regex }
      ];
    }

    const issues = await Issue.find(filter).sort({ updatedAt: -1 });

    res.status(200).json({
      issues,
      total: issues.length
    });
  } catch (err) {
    next(err);
  }
}

export async function getIssueById(req, res, next) {
  try {
    validateIssueId(req.params.id);
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      throw new AppError('Issue not found.', 404);
    }
    res.status(200).json({ issue });
  } catch (err) {
    next(err);
  }
}

export async function createIssue(req, res, next) {
  try {
    const payload = pickAllowedFields(req.body, CREATABLE_FIELDS);
    const reporter =
      typeof payload.reporterName === 'string' ? payload.reporterName.trim() : 'Unknown';
    const assigned = typeof payload.assignedTo === 'string' ? payload.assignedTo.trim() : '';

    const activityHistory = [
      {
        actionType: 'CREATED',
        actorName: reporter || 'Unknown',
        details: `Issue created with priority ${payload.priority || 'Medium'} in ${
          payload.category || 'unspecified'
        } category.`
      }
    ];

    if (assigned) {
      activityHistory.push({
        actionType: 'ASSIGNED',
        actorName: reporter || 'Unknown',
        details: `Assigned to ${assigned}.`
      });
    }

    const issue = await Issue.create({
      ...payload,
      status: 'Open',
      activityHistory
    });

    res.status(201).json({ issue });
  } catch (err) {
    next(err);
  }
}

export async function updateIssue(req, res, next) {
  try {
    validateIssueId(req.params.id);

    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'status')) {
      throw new AppError(
        'Status cannot be updated directly. Use the dedicated workflow transition endpoints.',
        400
      );
    }

    const updates = pickAllowedFields(req.body, UPDATABLE_FIELDS);
    if (Object.keys(updates).length === 0) {
      throw new AppError('No valid updatable fields were provided.', 400);
    }

    const existing = await Issue.findById(req.params.id);
    if (!existing) {
      throw new AppError('Issue not found.', 404);
    }

    const actorName =
      typeof req.body?.actorName === 'string' && req.body.actorName.trim()
        ? req.body.actorName.trim().slice(0, 80)
        : existing.assignedTo || existing.reporterName || 'Developer';

    const previousAssigned = existing.assignedTo || '';
    const changedFields = [];

    for (const [key, value] of Object.entries(updates)) {
      const normalizedNew = typeof value === 'string' ? value.trim() : value;
      const normalizedOld = typeof existing[key] === 'string' ? existing[key].trim() : existing[key];
      if (normalizedNew !== normalizedOld) {
        if (key !== 'assignedTo') {
          changedFields.push(key);
        }
        existing[key] = value;
      }
    }

    const nextAssigned = (existing.assignedTo || '').trim();
    if (Object.prototype.hasOwnProperty.call(updates, 'assignedTo') && nextAssigned !== previousAssigned) {
      existing.activityHistory.push({
        actionType: 'ASSIGNED',
        actorName,
        details: nextAssigned
          ? `Assigned developer changed from "${previousAssigned || 'Unassigned'}" to "${nextAssigned}".`
          : `Unassigned developer "${previousAssigned}".`
      });
    }

    if (changedFields.length > 0) {
      existing.activityHistory.push({
        actionType: 'UPDATED',
        actorName,
        details: `Updated issue fields: ${changedFields.join(', ')}.`
      });
    }

    await existing.save();
    res.status(200).json({ issue: existing });
  } catch (err) {
    next(err);
  }
}

export async function deleteIssue(req, res, next) {
  try {
    validateIssueId(req.params.id);
    const deleted = await Issue.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new AppError('Issue not found.', 404);
    }

    res.status(200).json({
      message: 'Issue deleted successfully.',
      id: deleted._id
    });
  } catch (err) {
    next(err);
  }
}

export async function startInvestigation(req, res, next) {
  try {
    validateIssueId(req.params.id);
    const actorName = requireNonEmptyString(req.body?.actorName, 'Developer name', {
      min: 2,
      max: 80
    });

    const existing = await Issue.findById(req.params.id);
    if (!existing) {
      throw new AppError('Issue not found.', 404);
    }

    assertValidTransition(existing.status, 'In Progress');

    const updateSet = { status: 'In Progress' };
    if (!existing.assignedTo) {
      updateSet.assignedTo = actorName;
    }

    const updated = await Issue.findOneAndUpdate(
      { _id: req.params.id, status: existing.status },
      {
        $set: updateSet,
        $push: {
          activityHistory: {
            actionType: 'INVESTIGATION_STARTED',
            actorName,
            details: `Investigation started (status moved from ${existing.status} to In Progress).`
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      throw new AppError('Issue status changed concurrently. Please refresh and try again.', 409);
    }

    res.status(200).json({ issue: updated });
  } catch (err) {
    next(err);
  }
}

export async function resolveIssue(req, res, next) {
  try {
    validateIssueId(req.params.id);

    const resolverName = requireNonEmptyString(req.body?.resolverName, 'Resolver name', {
      min: 2,
      max: 80
    });
    const rootCause = requireNonEmptyString(req.body?.rootCause, 'Root cause', {
      min: 5,
      max: 3000
    });
    const solutionExplanation = requireNonEmptyString(
      req.body?.solutionExplanation,
      'Solution explanation',
      { min: 5, max: 5000 }
    );

    const codeSnippet = typeof req.body?.codeSnippet === 'string' ? req.body.codeSnippet : '';
    if (codeSnippet.length > 10000) {
      throw new AppError('Code snippet must not exceed 10000 characters.', 400);
    }

    const referenceUrl =
      typeof req.body?.referenceUrl === 'string' ? req.body.referenceUrl.trim() : '';
    if (referenceUrl && !isSafeHttpUrl(referenceUrl)) {
      throw new AppError('Reference URL must be a valid http or https URL.', 400);
    }

    const existing = await Issue.findById(req.params.id);
    if (!existing) {
      throw new AppError('Issue not found.', 404);
    }

    assertValidTransition(existing.status, 'Resolved');

    const newResolution = {
      resolverName,
      rootCause,
      solutionExplanation,
      codeSnippet,
      referenceUrl,
      resolvedAt: new Date()
    };

    const updated = await Issue.findOneAndUpdate(
      { _id: req.params.id, status: 'In Progress' },
      {
        $set: { status: 'Resolved' },
        $push: {
          resolutions: newResolution,
          activityHistory: {
            actionType: 'RESOLUTION_SUBMITTED',
            actorName: resolverName,
            details: `Resolution #${existing.resolutions.length + 1} submitted.`
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      throw new AppError('Issue status changed concurrently. Please refresh and try again.', 409);
    }

    res.status(200).json({ issue: updated });
  } catch (err) {
    next(err);
  }
}

export async function closeIssue(req, res, next) {
  try {
    validateIssueId(req.params.id);

    const verifierName = requireNonEmptyString(req.body?.verifierName, 'Verifier name', {
      min: 2,
      max: 80
    });
    const verificationNotes = requireNonEmptyString(
      req.body?.verificationNotes,
      'Verification notes',
      { min: 3, max: 2000 }
    );

    const existing = await Issue.findById(req.params.id);
    if (!existing) {
      throw new AppError('Issue not found.', 404);
    }

    assertValidTransition(existing.status, 'Closed');

    if (!existing.resolutions || existing.resolutions.length === 0) {
      throw new AppError('Cannot verify and close an issue without a submitted resolution.', 409);
    }

    const latestIndex = existing.resolutions.length - 1;
    const verificationField = `resolutions.${latestIndex}.verification`;

    const updated = await Issue.findOneAndUpdate(
      { _id: req.params.id, status: 'Resolved' },
      {
        $set: {
          status: 'Closed',
          [verificationField]: {
            verifierName,
            verificationNotes,
            verifiedAt: new Date()
          }
        },
        $push: {
          activityHistory: {
            actionType: 'VERIFIED_AND_CLOSED',
            actorName: verifierName,
            details: `Verified and closed: ${verificationNotes.slice(0, 200)}`
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      throw new AppError('Issue status changed concurrently. Please refresh and try again.', 409);
    }

    res.status(200).json({ issue: updated });
  } catch (err) {
    next(err);
  }
}

export async function reopenIssue(req, res, next) {
  try {
    validateIssueId(req.params.id);

    const reopenedBy = requireNonEmptyString(req.body?.reopenedBy, 'Name of person reopening', {
      min: 2,
      max: 80
    });
    const reason = requireNonEmptyString(req.body?.reason, 'Reason for reopening', {
      min: 3,
      max: 2000
    });

    const existing = await Issue.findById(req.params.id);
    if (!existing) {
      throw new AppError('Issue not found.', 404);
    }

    assertValidTransition(existing.status, 'Reopened');

    const updated = await Issue.findOneAndUpdate(
      { _id: req.params.id, status: existing.status },
      {
        $set: { status: 'Reopened' },
        $push: {
          activityHistory: {
            actionType: 'REOPENED',
            actorName: reopenedBy,
            details: `Reopened from ${existing.status}: ${reason.slice(0, 300)}`
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      throw new AppError('Issue status changed concurrently. Please refresh and try again.', 409);
    }

    res.status(200).json({ issue: updated });
  } catch (err) {
    next(err);
  }
}

export async function addComment(req, res, next) {
  try {
    validateIssueId(req.params.id);

    const authorName = requireNonEmptyString(req.body?.authorName, 'Author name', {
      min: 2,
      max: 80
    });
    const text = requireNonEmptyString(req.body?.text, 'Comment text', {
      min: 1,
      max: 2000
    });

    const updated = await Issue.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          comments: {
            authorName,
            text,
            createdAt: new Date()
          },
          activityHistory: {
            actionType: 'COMMENT_ADDED',
            actorName: authorName,
            details: `Added a comment: "${text.slice(0, 120)}${text.length > 120 ? '...' : ''}"`
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      throw new AppError('Issue not found.', 404);
    }

    res.status(201).json({ issue: updated });
  } catch (err) {
    next(err);
  }
}
