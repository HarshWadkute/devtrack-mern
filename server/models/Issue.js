import mongoose from 'mongoose';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES, ISSUE_STATUSES } from '../utils/workflow.js';
import { isSafeHttpUrl } from '../utils/validators.js';

const verificationSchema = new mongoose.Schema(
  {
    verifierName: {
      type: String,
      required: [true, 'Verifier name is required.'],
      trim: true,
      minlength: [2, 'Verifier name must be at least 2 characters.'],
      maxlength: [80, 'Verifier name must not exceed 80 characters.']
    },
    verificationNotes: {
      type: String,
      required: [true, 'Verification notes are required.'],
      trim: true,
      minlength: [3, 'Verification notes must be at least 3 characters.'],
      maxlength: [2000, 'Verification notes must not exceed 2000 characters.']
    },
    verifiedAt: {
      type: Date,
      required: true,
      default: Date.now
    }
  },
  { _id: false }
);

const resolutionSchema = new mongoose.Schema(
  {
    resolverName: {
      type: String,
      required: [true, 'Resolver name is required.'],
      trim: true,
      minlength: [2, 'Resolver name must be at least 2 characters.'],
      maxlength: [80, 'Resolver name must not exceed 80 characters.']
    },
    rootCause: {
      type: String,
      required: [true, 'Root cause is required.'],
      trim: true,
      minlength: [5, 'Root cause must be at least 5 characters.'],
      maxlength: [3000, 'Root cause must not exceed 3000 characters.']
    },
    solutionExplanation: {
      type: String,
      required: [true, 'Detailed solution explanation is required.'],
      trim: true,
      minlength: [5, 'Solution explanation must be at least 5 characters.'],
      maxlength: [5000, 'Solution explanation must not exceed 5000 characters.']
    },
    codeSnippet: {
      type: String,
      default: '',
      maxlength: [10000, 'Code snippet must not exceed 10000 characters.']
    },
    referenceUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Reference URL must not exceed 500 characters.'],
      validate: {
        validator: isSafeHttpUrl,
        message: 'Reference URL must be a valid http or https URL.'
      }
    },
    resolvedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    verification: {
      type: verificationSchema,
      default: undefined
    }
  },
  { _id: true }
);

const commentSchema = new mongoose.Schema(
  {
    authorName: {
      type: String,
      required: [true, 'Author name is required.'],
      trim: true,
      minlength: [2, 'Author name must be at least 2 characters.'],
      maxlength: [80, 'Author name must not exceed 80 characters.']
    },
    text: {
      type: String,
      required: [true, 'Comment text is required.'],
      trim: true,
      minlength: [1, 'Comment text cannot be empty.'],
      maxlength: [2000, 'Comment text must not exceed 2000 characters.']
    },
    createdAt: {
      type: Date,
      required: true,
      default: Date.now
    }
  },
  { _id: true }
);

const activitySchema = new mongoose.Schema(
  {
    actionType: {
      type: String,
      required: true,
      enum: [
        'CREATED',
        'UPDATED',
        'ASSIGNED',
        'INVESTIGATION_STARTED',
        'COMMENT_ADDED',
        'RESOLUTION_SUBMITTED',
        'VERIFIED_AND_CLOSED',
        'REOPENED'
      ]
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    details: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Issue title is required.'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters.'],
      maxlength: [150, 'Title must not exceed 150 characters.']
    },
    description: {
      type: String,
      required: [true, 'Issue description is required.'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters.'],
      maxlength: [5000, 'Description must not exceed 5000 characters.']
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      enum: {
        values: ISSUE_CATEGORIES,
        message: `Category must be one of: ${ISSUE_CATEGORIES.join(', ')}.`
      }
    },
    priority: {
      type: String,
      required: [true, 'Priority is required.'],
      enum: {
        values: ISSUE_PRIORITIES,
        message: `Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}.`
      },
      default: 'Medium'
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ISSUE_STATUSES,
        message: `Status must be one of: ${ISSUE_STATUSES.join(', ')}.`
      },
      default: 'Open'
    },
    reporterName: {
      type: String,
      required: [true, 'Reporter name is required.'],
      trim: true,
      minlength: [2, 'Reporter name must be at least 2 characters.'],
      maxlength: [80, 'Reporter name must not exceed 80 characters.']
    },
    assignedTo: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Assigned developer name must not exceed 80 characters.']
    },
    stepsToReproduce: {
      type: String,
      trim: true,
      default: '',
      maxlength: [4000, 'Steps to reproduce must not exceed 4000 characters.']
    },
    expectedBehaviour: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Expected behaviour must not exceed 2000 characters.']
    },
    actualBehaviour: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Actual behaviour must not exceed 2000 characters.']
    },
    resolutions: {
      type: [resolutionSchema],
      default: []
    },
    comments: {
      type: [commentSchema],
      default: []
    },
    activityHistory: {
      type: [activitySchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

issueSchema.index({ status: 1, priority: 1, category: 1, createdAt: -1 });
issueSchema.index({ updatedAt: -1 });

const Issue = mongoose.model('Issue', issueSchema);

export default Issue;
