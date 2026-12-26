import mongoose from 'mongoose';

export const BUG_CATEGORIES = [
  'UI/UX Bug',
  'Functional Bug',
  'Frontend Bug',
  'Backend Bug',
  'API Bug',
  'Database Bug',
  'Performance Bug',
  'Security Bug',
  'Compatibility Bug',
  'Validation Bug',
  'Authentication Bug',
  'Payment Bug',
  'Other',
];

export const BUG_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const BUG_SEVERITIES = ['Minor', 'Moderate', 'Major', 'Critical'];
export const BUG_STATUSES = [
  'Open',
  'Assigned',
  'In Progress',
  'Under Testing',
  'Resolved',
  'Closed',
  'Reopened',
  'Duplicate',
  'Rejected',
];
export const BUG_ENVIRONMENTS = ['development', 'staging', 'qa', 'production'];

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bugSchema = new mongoose.Schema(
  {
    bugId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Bug title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Bug description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    category: {
      type: String,
      enum: BUG_CATEGORIES,
      default: 'Functional Bug',
    },
    severity: {
      type: String,
      enum: BUG_SEVERITIES,
      default: 'Moderate',
    },
    priority: {
      type: String,
      enum: BUG_PRIORITIES,
      default: 'Medium',
    },
    aiRecommendedPriority: {
      type: String,
      enum: [...BUG_PRIORITIES, null],
      default: null,
    },
    aiPriorityReason: {
      type: String,
      default: '',
      maxlength: 500,
    },
    status: {
      type: String,
      enum: BUG_STATUSES,
      default: 'Open',
    },
    stepsToReproduce: {
      type: String,
      trim: true,
      default: '',
      maxlength: 4000,
    },
    expectedBehavior: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    actualBehavior: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    errorMessage: {
      type: String,
      trim: true,
      default: '',
      maxlength: 10000,
    },
    codeSnippet: {
      type: String,
      default: '',
      maxlength: 15000,
    },
    browserOrOs: {
      type: String,
      trim: true,
      default: '',
      maxlength: 160,
    },
    environment: {
      type: String,
      enum: BUG_ENVIRONMENTS,
      default: 'development',
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    dueDate: {
      type: Date,
      default: null,
    },
    resolutionDetails: {
      type: String,
      trim: true,
      default: '',
      maxlength: 4000,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    duplicateOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bug',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

bugSchema.index({ project: 1, status: 1 });
bugSchema.index({ assignedTo: 1, status: 1 });
bugSchema.index({ reporter: 1 });
bugSchema.index({ priority: 1 });
bugSchema.index({ category: 1 });
bugSchema.index({ dueDate: 1 });
bugSchema.index({ createdAt: -1 });
bugSchema.index({ title: 'text', description: 'text', errorMessage: 'text' });

export const Bug = mongoose.models.Bug || mongoose.model('Bug', bugSchema);
export default Bug;
